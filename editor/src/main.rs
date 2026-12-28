//! Kite School Editor: ein Fenster auf WebView2, die Dateien des Schul-Repos und git. Kein Server, kein offener Port.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod ablage;
mod claude;
mod git;
mod github;
mod schutz;

use std::borrow::Cow;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard, mpsc};
use std::time::Instant;
use std::{env, fs, thread};

use base64::Engine;
use serde_json::{Value, json};
use tao::dpi::{LogicalSize, PhysicalPosition};
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use tao::platform::windows::{IconExtWindows, WindowBuilderExtWindows};
use tao::window::{Icon, Theme, WindowBuilder};
use windows::Win32::Foundation::{ERROR_ALREADY_EXISTS, GetLastError};
use windows::Win32::System::Threading::CreateMutexW;
use windows::Win32::UI::Shell::ShellExecuteW;
use windows::Win32::UI::WindowsAndMessaging::{FindWindowW, SW_RESTORE, SW_SHOWNORMAL, SetForegroundWindow, ShowWindow};
use windows::core::{HSTRING, PCWSTR, w};
use wry::http::{Request, Response, header};
use wry::{NewWindowResponse, PermissionKind, PermissionResponse, WebContext, WebViewBuilder, WebViewBuilderExtWindows};

const URSPRUNG: &str = "http://app.localhost/";
const TITEL: &str = "Kite School Editor";
const REPO: &str = "https://github.com/xMrLeen/schule";
/// So lange darf man ohne Netz weiterschreiben, nachdem GitHub einen zuletzt bestätigt hat.
const OHNE_NETZ: u64 = 30 * 24 * 3600;

enum Ereignis {
    Ipc(String),
    Antwort(u64, Result<Value, String>),
    /// Eine Zeile von Claude Code, oder das Ende des Laufs
    Claude(Result<String, Option<String>>),
}

macro_rules! bau {
    ($($name:literal => $typ:literal),* $(,)?) => {
        fn datei(name: &str) -> Option<(&'static [u8], &'static str)> {
            match name {
                $($name => Some((include_bytes!(concat!("../ui/bau/", $name)) as &[u8], $typ)),)*
                _ => None,
            }
        }
    };
}
bau! {
    "index.html" => "text/html; charset=utf-8",
    "app.js" => "text/javascript",
    "app.css" => "text/css",
    "pdf.js" => "text/javascript",
    "pdf.worker.js" => "text/javascript",
    "dm-sans.woff2" => "font/woff2",
    "dm-sans-ext.woff2" => "font/woff2",
    "icon.png" => "image/png",
}

struct Zustand {
    repo: Option<PathBuf>,
    remote: String,
    angemeldet: Option<github::Anmeldung>,
    /// GitHub war nicht erreichbar, aber dieses Konto wurde hier vor Kurzem bestätigt
    ohne_netz: Option<String>,
    faktor: schutz::Faktor,
}

struct App {
    daten: PathBuf,
    z: Mutex<Zustand>,
    /// Sync und Dateiänderungen kommen sich nicht in die Quere
    platte: Mutex<()>,
    claude: claude::Claude,
}

fn halt<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

fn test(name: &str) -> Option<String> {
    env::var(format!("KSE_{name}")).ok()
}

impl App {
    fn einstellungen(&self) -> Value {
        fs::read_to_string(self.daten.join("einstellungen.json")).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_else(|| json!({}))
    }
    fn stelle_ein(&self, name: &str, wert: Value) {
        let mut e = self.einstellungen();
        e[name] = wert;
        let _ = fs::create_dir_all(&self.daten);
        let _ = fs::write(self.daten.join("einstellungen.json"), e.to_string());
    }
    fn repo(&self) -> Result<PathBuf, String> {
        halt(&self.z).repo.clone().ok_or_else(|| "Es ist kein Ordner geöffnet.".into())
    }
    fn korb(&self) -> PathBuf {
        self.daten.join("papierkorb")
    }
    fn setze_repo(&self, p: PathBuf) {
        self.stelle_ein("repo", json!(p.to_string_lossy()));
        let remote = git::remote(&p);
        let mut z = halt(&self.z);
        (z.repo, z.remote, z.angemeldet, z.ohne_netz) = (Some(p), remote, None, None);
    }
    /// Jeder Befehl, der etwas verändert, kommt hier vorbei.
    fn darf(&self) -> Result<PathBuf, String> {
        let z = halt(&self.z);
        let repo = z.repo.clone().ok_or("Es ist kein Ordner geöffnet.")?;
        if z.angemeldet.is_none() && z.ohne_netz.is_none() {
            return Err("Nur lesen: Melde dich zuerst bei GitHub an.".into());
        }
        if z.faktor.gesperrt() {
            return Err("Gesperrt: Gib zuerst den Code aus der Authenticator-App ein.".into());
        }
        Ok(repo)
    }
    fn lage(&self) -> Value {
        let z = halt(&self.z);
        json!({
            "repo": z.repo.as_ref().map(|p| p.to_string_lossy().into_owned()),
            "github": github::adresse(&z.remote).map(|(b, r)| format!("{b}/{r}")),
            "login": z.angemeldet.as_ref().map(|a| a.login.clone()),
            "ohneNetz": z.ohne_netz,
            "faktor": { "an": z.faktor.an(), "gesperrt": z.faktor.gesperrt() },
            "abgemeldet": self.einstellungen()["abgemeldet"] == true,
        })
    }
    fn melde_an(&self, still: bool) -> Result<Value, String> {
        let remote = halt(&self.z).remote.clone();
        #[cfg(debug_assertions)]
        if let Some(login) = test("TEST_ANMELDUNG") {
            // nur im Debug-Bau: Durchlauf gegen einen Wegwerf-Klon ohne GitHub
            if login == "offline" {
                return self.ohne_netz("test");
            }
            halt(&self.z).angemeldet = Some(github::Anmeldung { login: login.clone(), id: 1 });
            let _ = schutz::merke(&self.daten.join("anmeldung.bin"), &json!({ "login": login, "repo": "test", "zeit": schutz::sekunden() }));
            return Ok(self.lage());
        }
        let (besitzer, repo) = github::adresse(&remote).ok_or("Dieser Ordner gehört zu keinem Repo auf GitHub.")?;
        let ganz = format!("{besitzer}/{repo}");
        match github::melde_an(&besitzer, &repo, still) {
            Ok(a) => {
                let _ = schutz::merke(&self.daten.join("anmeldung.bin"), &json!({ "login": a.login, "repo": ganz, "zeit": schutz::sekunden() }));
                self.stelle_ein("abgemeldet", json!(false));
                let mut z = halt(&self.z);
                (z.angemeldet, z.ohne_netz) = (Some(a), None);
            }
            Err(github::Fehler::Offline) => return self.ohne_netz(&ganz),
            Err(github::Fehler::Nein(e)) => {
                let mut z = halt(&self.z);
                (z.angemeldet, z.ohne_netz) = (None, None);
                return Err(e);
            }
        }
        Ok(self.lage())
    }
    /// Fragen darf man immer, schreiben nur mit denselben Rechten wie im Editor.
    fn frage_claude(&self, a: &Value, post: EventLoopProxy<Ereignis>) -> Result<Value, String> {
        let (repo, schreiben) = (self.repo()?, self.darf().is_ok());
        let text = a["text"].as_str().unwrap_or("").trim();
        if text.is_empty() {
            return Err("Die Nachricht ist leer.".into());
        }
        let liste = ablage::lade(&repo);
        let privat: Vec<&str> = liste.as_array().into_iter().flatten().filter_map(|d| d["pfad"].as_str()).filter(|p| p.starts_with("privat/")).take(300).collect();
        self.claude.frage(&repo, text, a["sitzung"].as_str(), schreiben, &privat.join("\n"), move |z| drop(post.send_event(Ereignis::Claude(z))))?;
        Ok(json!({ "schreiben": schreiben }))
    }
    fn ohne_netz(&self, repo: &str) -> Result<Value, String> {
        let m = schutz::erinnere(&self.daten.join("anmeldung.bin")).filter(|m| m["repo"] == repo && schutz::sekunden().saturating_sub(m["zeit"].as_u64().unwrap_or(0)) < OHNE_NETZ);
        let Some(login) = m.and_then(|m| m["login"].as_str().map(str::to_string)) else {
            return Err("GitHub ist nicht erreichbar. Zum Schreiben braucht es einmal eine Anmeldung mit Internet.".into());
        };
        halt(&self.z).ohne_netz = Some(login);
        Ok(self.lage())
    }

    fn befehl(&self, cmd: &str, a: &Value) -> Result<Value, String> {
        let s = |k: &str| a[k].as_str().unwrap_or("");
        let gut = |r: Result<(), String>| r.map(|_| Value::Null);
        match cmd {
            "start" => Ok(json!({ "lage": self.lage(), "einstellungen": self.einstellungen(), "version": env!("CARGO_PKG_VERSION") })),
            "lage" => Ok(self.lage()),
            "lade" => {
                let _p = halt(&self.platte);
                Ok(ablage::lade(&self.repo()?))
            }
            "einstellen" if matches!(s("name"), "aussehen" | "ansicht") => {
                self.stelle_ein(s("name"), a["wert"].clone());
                Ok(Value::Null)
            }
            "schreib" => {
                let (r, _p) = (self.darf()?, halt(&self.platte));
                gut(ablage::schreib(&r, s("pfad"), s("text"), if a["ueber"] == true { None } else { Some(&a["vorher"]) }))
            }
            "legeAb" => {
                let bytes = base64::engine::general_purpose::STANDARD.decode(s("daten")).map_err(|_| "Die Datei kam unvollständig an.")?;
                let (r, _p) = (self.darf()?, halt(&self.platte));
                ablage::lege_ab(&r, s("pfad"), &bytes).map(Value::String)
            }
            "verschieb" => {
                let (r, _p) = (self.darf()?, halt(&self.platte));
                gut(ablage::verschieb(&r, s("von"), s("nach")))
            }
            "loesch" => {
                let (r, _p) = (self.darf()?, halt(&self.platte));
                ablage::loesch(&r, &self.korb(), s("pfad")).map(Value::String)
            }
            "zurueck" => {
                let (r, _p) = (self.darf()?, halt(&self.platte));
                ablage::zurueck(&r, &self.korb(), s("id")).map(Value::String)
            }
            "papierkorb" => Ok(json!(ablage::papierkorb(&self.repo()?, &self.korb()))),
            "stand" => git::stand(&self.repo()?),
            "sync" => {
                let (r, _p) = (self.darf()?, halt(&self.platte));
                let nachricht = s("nachricht").trim();
                if nachricht.is_empty() {
                    return Err("Schreib kurz, was du geändert hast.".into());
                }
                let wer = halt(&self.z).angemeldet.as_ref().map(|a| (a.login.clone(), a.id));
                if wer.is_none() {
                    return Err("Ohne Verbindung zu GitHub geht kein Abgleich. Deine Änderungen sind auf dem PC gespeichert.".into());
                }
                git::sync(&r, nachricht, wer.as_ref().map(|(l, i)| (l.as_str(), *i)))
            }
            "anmelden" => self.melde_an(a["still"] == true),
            "abmelden" => {
                let _ = fs::remove_file(self.daten.join("anmeldung.bin"));
                self.stelle_ein("abgemeldet", json!(true));
                let mut z = halt(&self.z);
                (z.angemeldet, z.ohne_netz) = (None, None);
                drop(z);
                Ok(self.lage())
            }
            // Einschalten darf nur, wer angemeldet ist
            "faktorNeu" => {
                self.darf()?;
                halt(&self.z).faktor.beginne()
            }
            "faktorEin" => {
                self.darf()?;
                halt(&self.z).faktor.schalte_ein(s("code"), schutz::sekunden())?;
                Ok(self.lage())
            }
            "faktorAus" => {
                halt(&self.z).faktor.schalte_aus(s("code"), schutz::sekunden())?;
                Ok(self.lage())
            }
            "entsperren" => {
                halt(&self.z).faktor.pruefe(s("code"), schutz::sekunden())?;
                Ok(self.lage())
            }
            "sperren" => {
                halt(&self.z).faktor.offen = false;
                Ok(self.lage())
            }
            "ordner" => {
                let Some(p) = rfd::FileDialog::new().set_title("Ordner des Schul-Repos wählen").pick_folder() else { return Ok(Value::Null) };
                if !ablage::ist_repo(&p) {
                    return Err("In diesem Ordner liegt kein Schul-Repo (es fehlt «inhalt/seite.json» oder «.git»).".into());
                }
                self.setze_repo(p);
                Ok(self.lage())
            }
            "klonen" => {
                let Some(p) = rfd::FileDialog::new().set_title("Wohin soll der Ordner «schule»?").pick_folder() else { return Ok(Value::Null) };
                let ziel = p.join("schule");
                if ziel.exists() {
                    return Err(format!("{} gibt es schon.", ziel.display()));
                }
                git::klone(REPO, &ziel)?;
                if !ablage::ist_repo(&ziel) {
                    return Err("Das Repo auf GitHub ist noch leer. Lade zuerst die Webseite hoch.".into());
                }
                self.setze_repo(ziel);
                Ok(self.lage())
            }
            "oeffne" => {
                let p = ablage::pfad(&self.repo()?, s("pfad"), false)?;
                if !p.is_file() {
                    return Err("Die Datei gibt es nicht mehr.".into());
                }
                shell(&p.to_string_lossy());
                Ok(Value::Null)
            }
            "url" => {
                let u = s("url");
                if !(u.starts_with("https://") || u.starts_with("http://")) || u.contains(char::is_whitespace) {
                    return Err("Nur Links ins Web lassen sich öffnen.".into());
                }
                shell(u);
                Ok(Value::Null)
            }
            _ => Err(format!("Unbekannter Befehl {cmd}")),
        }
    }
}

fn shell(was: &str) {
    unsafe {
        ShellExecuteW(None, w!("open"), &HSTRING::from(was), PCWSTR::null(), PCWSTR::null(), SW_SHOWNORMAL);
    }
}

fn antwort(status: u16, typ: &str, inhalt: Cow<'static, [u8]>) -> Response<Cow<'static, [u8]>> {
    let csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'";
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, typ)
        .header("Content-Security-Policy", csp)
        .header("X-Content-Type-Options", "nosniff")
        .header(header::CACHE_CONTROL, "no-store")
        .body(inhalt)
        .unwrap()
}
fn entziffre(s: &str) -> String {
    let (b, mut aus, mut i) = (s.as_bytes(), Vec::new(), 0);
    while i < b.len() {
        if b[i] == b'%'
            && let Some(x) = s.get(i + 1..i + 3).and_then(|h| u8::from_str_radix(h, 16).ok())
        {
            aus.push(x);
            i += 3;
        } else {
            aus.push(b[i]);
            i += 1;
        }
    }
    String::from_utf8_lossy(&aus).into_owned()
}
fn liefere(app: &App, pfad: &str) -> Response<Cow<'static, [u8]>> {
    let pfad = entziffre(pfad.trim_start_matches('/'));
    if let Some(rel) = pfad.strip_prefix("repo/") {
        let p = app.repo().and_then(|r| ablage::pfad(&r, rel, false));
        let typ = match rel.rsplit('.').next().unwrap_or("").to_ascii_lowercase().as_str() {
            "svg" => "image/svg+xml",
            "png" => "image/png",
            "jpg" | "jpeg" => "image/jpeg",
            "webp" => "image/webp",
            "gif" => "image/gif",
            _ => "application/octet-stream",
        };
        return match p.ok().and_then(|p| fs::read(p).ok()) {
            Some(b) => antwort(200, typ, Cow::Owned(b)),
            None => antwort(404, "text/plain", Cow::Borrowed(b"")),
        };
    }
    match datei(if pfad.is_empty() { "index.html" } else { &pfad }) {
        Some((b, typ)) => antwort(200, typ, Cow::Borrowed(b)),
        None => antwort(404, "text/plain", Cow::Borrowed(b"")),
    }
}

/// Je Datenordner ein Fenster: ein zweiter Start holt das erste nach vorn.
fn laeuft_schon(daten: &Path) -> bool {
    let h = daten.to_string_lossy().to_lowercase().bytes().fold(0xcbf29ce484222325u64, |h, b| (h ^ b as u64).wrapping_mul(0x100000001b3));
    unsafe {
        let m = CreateMutexW(None, true, &HSTRING::from(format!("Local\\KiteSchoolEditor-{h:x}")));
        if m.is_ok() && GetLastError() == ERROR_ALREADY_EXISTS {
            if let Ok(f) = FindWindowW(PCWSTR::null(), &HSTRING::from(TITEL)) {
                let _ = ShowWindow(f, SW_RESTORE);
                let _ = SetForegroundWindow(f);
            }
            return true;
        }
        std::mem::forget(m);
    }
    false
}

fn main() {
    let ordner = |v: &str| PathBuf::from(env::var(v).unwrap_or_default()).join(TITEL);
    let (daten, web) = match test("DATEN") {
        Some(d) => (PathBuf::from(&d), PathBuf::from(d).join("webview")),
        None => (ordner("APPDATA"), ordner("LOCALAPPDATA").join("webview")),
    };
    if laeuft_schon(&daten) {
        return;
    }
    let app = Arc::new(App {
        z: Mutex::new(Zustand { repo: None, remote: String::new(), angemeldet: None, ohne_netz: None, faktor: schutz::Faktor::new(daten.join("zweiter-faktor.bin")) }),
        platte: Mutex::new(()),
        claude: Default::default(),
        daten,
    });
    let e = app.einstellungen();
    let exe = env::current_exe().ok().and_then(|p| p.parent().map(Path::to_path_buf));
    let start = test("REPO").map(PathBuf::from).or(exe);
    if let Some(p) = ablage::finde(start.as_deref(), e["repo"].as_str()) {
        app.setze_repo(p);
    }
    ablage::raeume_auf(&app.korb());

    let schleife = EventLoopBuilder::<Ereignis>::with_user_event().build();
    let post = schleife.create_proxy();
    let zahl = |k: &str, sonst: f64| e["fenster"][k].as_f64().unwrap_or(sonst);
    let icon = || Icon::from_resource(1, None).ok();
    let ort = test("FENSTER").and_then(|v| v.split_once(',').and_then(|(x, y)| Some((x.parse::<i32>().ok()?, y.parse::<i32>().ok()?))));
    let fenster = WindowBuilder::new()
        .with_title(TITEL)
        .with_inner_size(LogicalSize::new(zahl("b", 1360.0), zahl("h", 860.0)))
        .with_min_inner_size(LogicalSize::new(720.0, 520.0))
        .with_background_color((10, 19, 40, 255))
        .with_maximized(ort.is_none() && e["fenster"]["gross"] == true)
        .with_window_icon(icon())
        .with_taskbar_icon(icon())
        .with_visible(false)
        .build(&schleife)
        .expect("Fenster");
    if let Some((x, y)) = ort {
        fenster.set_outer_position(PhysicalPosition::new(x, y));
    }

    let mut kontext = WebContext::new(Some(web));
    let mut args = String::from("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection");
    if let Some(mehr) = test("BROWSER_ARGS") {
        args = format!("{args} {mehr}");
    }
    let (ipc, quelle) = (post.clone(), app.clone());
    let webview = WebViewBuilder::new_with_web_context(&mut kontext)
        .with_custom_protocol("app".into(), move |_, req| liefere(&quelle, req.uri().path()))
        .with_url("app://localhost/index.html")
        .with_background_color((10, 19, 40, 255))
        .with_additional_browser_args(args)
        .with_browser_accelerator_keys(false)
        .with_ipc_handler(move |req: Request<String>| {
            // nur die eigene Seite darf mit dem Programm reden
            if req.uri().to_string().starts_with(URSPRUNG) {
                let _ = ipc.send_event(Ereignis::Ipc(req.into_body()));
            }
        })
        .with_navigation_handler(|url: String| url.starts_with(URSPRUNG) && !url.contains("/repo/"))
        .with_new_window_req_handler(|_, _| NewWindowResponse::Deny)
        .with_permission_handler(|art| match art {
            PermissionKind::ClipboardRead => PermissionResponse::Allow,
            _ => PermissionResponse::Deny,
        })
        .build(&fenster)
        .expect("WebView2 fehlt. Installiere die Microsoft Edge WebView2 Runtime.");

    // Dateibefehle laufen der Reihe nach; was dauern kann (git, Netz, Dialoge), läuft daneben
    let (reihe, warten) = mpsc::channel::<(u64, String, Value)>();
    {
        let (app, post) = (app.clone(), post.clone());
        thread::spawn(move || {
            for (id, cmd, a) in warten {
                let _ = post.send_event(Ereignis::Antwort(id, app.befehl(&cmd, &a)));
            }
        });
    }
    let nebenher = |post: &EventLoopProxy<Ereignis>, app: &Arc<App>, id: u64, cmd: String, a: Value| {
        let (post, app) = (post.clone(), app.clone());
        thread::spawn(move || drop(post.send_event(Ereignis::Antwort(id, app.befehl(&cmd, &a)))));
    };

    let (mut gezeigt, mut gefragt) = (false, None::<Instant>);
    let merke_fenster = {
        let app = app.clone();
        move |f: &tao::window::Window| {
            if ort.is_none() && !f.is_minimized() {
                let g = f.inner_size().to_logical::<f64>(f.scale_factor());
                let alt = app.einstellungen()["fenster"].clone();
                let gross = f.is_maximized();
                app.stelle_ein("fenster", if gross { json!({ "b": alt["b"], "h": alt["h"], "gross": true }) } else { json!({ "b": g.width, "h": g.height, "gross": false }) });
            }
        }
    };

    schleife.run(move |ereignis, _, fluss| {
        *fluss = ControlFlow::Wait;
        match ereignis {
            Event::UserEvent(Ereignis::Antwort(id, r)) => {
                let (ok, v) = match r {
                    Ok(v) => (true, v),
                    Err(e) => (false, Value::String(e)),
                };
                let _ = webview.evaluate_script(&format!("window.__antwort({id},{ok},{v})"));
            }
            Event::UserEvent(Ereignis::Claude(z)) => {
                // die Zeile kommt als Zeichenkette hinüber und wird erst dort gelesen
                let (zeile, ende, fehler) = match z {
                    Ok(z) => (Value::String(z), false, Value::Null),
                    Err(f) => (Value::Null, true, json!(f)),
                };
                let _ = webview.evaluate_script(&format!("window.__claude({zeile},{ende},{fehler})"));
            }
            Event::UserEvent(Ereignis::Ipc(roh)) => {
                let Ok(m) = serde_json::from_str::<Value>(&roh) else { return };
                let (id, cmd, a) = (m["id"].as_u64().unwrap_or(0), m["cmd"].as_str().unwrap_or("").to_string(), m["args"].clone());
                match cmd.as_str() {
                    "bereit" => {
                        if !gezeigt {
                            gezeigt = true;
                            fenster.set_visible(true);
                            if ort.is_none() {
                                fenster.set_focus();
                            }
                        }
                    }
                    "aussehen" => {
                        let hell = a["hell"] == true;
                        fenster.set_theme(Some(if hell { Theme::Light } else { Theme::Dark }));
                        fenster.set_background_color(Some(if hell { (221, 238, 253, 255) } else { (10, 19, 40, 255) }));
                    }
                    "claude" => drop(post.send_event(Ereignis::Antwort(id, app.frage_claude(&a, post.clone())))),
                    "claudeHalt" => {
                        app.claude.halt();
                        let _ = post.send_event(Ereignis::Antwort(id, Ok(Value::Null)));
                    }
                    "ende" => {
                        app.claude.halt();
                        merke_fenster(&fenster);
                        *fluss = ControlFlow::Exit;
                    }
                    "sync" | "anmelden" | "ordner" | "klonen" | "stand" => nebenher(&post, &app, id, cmd, a),
                    _ => drop(reihe.send((id, cmd, a))),
                }
            }
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => {
                // zuerst speichert die Seite; antwortet sie nicht, schliesst das zweite Mal immer
                if !gezeigt || gefragt.is_some_and(|t| t.elapsed().as_secs() < 5) {
                    app.claude.halt();
                    merke_fenster(&fenster);
                    *fluss = ControlFlow::Exit;
                } else {
                    gefragt = Some(Instant::now());
                    let _ = webview.evaluate_script("window.__schliessen()");
                }
            }
            _ => {}
        }
    });
}
