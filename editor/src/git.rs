//! Alles über das installierte git, ohne Konsolenfenster.
use std::io::Write;
use std::os::windows::process::CommandExt;
use std::path::Path;
use std::process::{Command, Output, Stdio};

use serde_json::{Value, json};

fn git(repo: Option<&Path>, still: bool) -> Command {
    let mut c = Command::new("git");
    c.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    if let Some(r) = repo {
        c.arg("-C").arg(r);
    }
    c.args(["-c", "core.quotepath=off", "-c", "core.editor=true"]);
    c.env("GIT_TERMINAL_PROMPT", "0").env("LC_ALL", "C").env("GIT_LITERAL_PATHSPECS", "1");
    if still {
        c.env("GCM_INTERACTIVE", "never");
    }
    c
}
fn lauf(mut c: Command) -> Result<Output, String> {
    c.stdin(Stdio::null()).output().map_err(|_| "git wurde nicht gefunden. Installiere Git für Windows (git-scm.com) und starte den Editor neu.".to_string())
}
fn text(b: &[u8]) -> String {
    String::from_utf8_lossy(b).trim_end().to_string()
}
fn ruf(repo: &Path, args: &[&str]) -> Result<String, String> {
    let mut c = git(Some(repo), false);
    c.args(args);
    let o = lauf(c)?;
    if o.status.success() { Ok(text(&o.stdout)) } else { Err(text(if o.stderr.is_empty() { &o.stdout } else { &o.stderr })) }
}

fn frage_zugang(befehl: &str, eingabe: &str, still: bool) -> Option<String> {
    let mut c = git(None, still);
    let mut k = c.args(["credential", befehl]).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().ok()?;
    k.stdin.take()?.write_all(eingabe.as_bytes()).ok()?;
    let o = k.wait_with_output().ok()?;
    o.status.success().then(|| String::from_utf8_lossy(&o.stdout).into_owned())
}
/// (Name, Token) aus dem Git Credential Manager
pub fn zugang(still: bool) -> Option<(String, String)> {
    let a = frage_zugang("fill", "protocol=https\nhost=github.com\n\n", still)?;
    let feld = |n: &str| a.lines().find_map(|z| z.strip_prefix(n)?.strip_prefix('=')).map(str::to_string);
    Some((feld("username").unwrap_or_default(), feld("password").filter(|p| !p.is_empty())?))
}
pub fn zugang_verwerfen(name: &str, token: &str) {
    frage_zugang("reject", &format!("protocol=https\nhost=github.com\nusername={name}\npassword={token}\n\n"), true);
}

pub fn remote(repo: &Path) -> String {
    ruf(repo, &["remote", "get-url", "origin"]).unwrap_or_default()
}

fn zweig(repo: &Path) -> Result<String, String> {
    ruf(repo, &["symbolic-ref", "--short", "HEAD"]).map_err(|_| "Das Repo steht auf keinem Zweig. Wechsle in einem Terminal mit «git switch main» zurück.".into())
}
fn mitten_drin(repo: &Path) -> bool {
    ["rebase-merge", "rebase-apply", "MERGE_HEAD", "CHERRY_PICK_HEAD"].iter().any(|n| ruf(repo, &["rev-parse", "--git-path", n]).is_ok_and(|p| repo.join(p).exists()))
}

/// Was hat sich in `inhalt/` geändert, und was wartet noch auf den Weg zu GitHub?
pub fn stand(repo: &Path) -> Result<Value, String> {
    let roh = ruf(repo, &["status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all", "--", "inhalt"])?;
    let aenderungen: Vec<Value> = roh
        .split('\0')
        .filter(|z| z.len() > 3)
        .map(|z| {
            let art = match &z[..2] {
                "??" => "neu",
                a if a.contains('D') => "weg",
                a if a.contains('A') => "neu",
                _ => "anders",
            };
            json!({ "art": art, "pfad": &z[3..] })
        })
        .collect();
    let hat = |r: &str| ruf(repo, &["rev-parse", "--verify", "-q", r]).is_ok();
    let bereich = if !hat("HEAD") { None } else if hat("@{u}") { Some("@{u}..HEAD") } else { Some("HEAD") };
    let wartet: Vec<String> = bereich.and_then(|b| ruf(repo, &["log", "--format=%s", "-n", "50", b]).ok()).map(|s| s.lines().map(str::to_string).collect()).unwrap_or_default();
    Ok(json!({ "aenderungen": aenderungen, "wartet": wartet, "remote": remote(repo), "zweig": zweig(repo).unwrap_or_default() }))
}

fn erklaere(e: &str) -> String {
    let k = e.to_lowercase();
    let hat = |l: &[&str]| l.iter().any(|x| k.contains(x));
    if hat(&["could not resolve host", "failed to connect", "timed out", "connection was reset", "unable to access"]) && !hat(&["403", "401"]) {
        "GitHub ist gerade nicht erreichbar. Deine Änderungen sind auf dem PC gespeichert, versuch es später nochmals.".into()
    } else if hat(&["403", "401", "permission", "authentication failed", "could not read username"]) {
        "GitHub hat das Schreiben abgelehnt. Melde dich in den Einstellungen neu an.".into()
    } else if hat(&["gh013", "gh001", "protected branch", "push protection"]) {
        format!("GitHub nimmt diesen Stand nicht an:\n{e}")
    } else {
        format!("git meldet:\n{e}")
    }
}

/// Speichern im Repo und mit GitHub abgleichen. Erzwingt nie etwas; bei einem Konflikt bleibt der eigene Stand als Commit auf dem PC.
pub fn sync(repo: &Path, nachricht: &str, wer: Option<(&str, u64)>) -> Result<Value, String> {
    if mitten_drin(repo) {
        return Err("Im Repo läuft noch ein angefangener Rebase oder Merge. Schliess ihn zuerst in einem Terminal ab («git status» zeigt, wie).".into());
    }
    let zweig = zweig(repo)?;
    if remote(repo).is_empty() {
        return Err("Das Repo kennt keine Adresse («origin») auf GitHub.".into());
    }
    let mut neu = false;
    ruf(repo, &["add", "-A", "--", "inhalt"])?;
    if !ruf(repo, &["diff", "--cached", "--name-only", "--", "inhalt"])?.is_empty() {
        let mut c = git(Some(repo), false);
        if let Some((login, id)) = wer.filter(|_| ruf(repo, &["config", "user.email"]).is_err()) {
            c.arg("-c").arg(format!("user.name={login}")).arg("-c").arg(format!("user.email={id}+{login}@users.noreply.github.com"));
        }
        // nur inhalt/, auch wenn jemand anderes schon etwas vorgemerkt hat
        c.args(["commit", "-q", "-m", nachricht, "--", "inhalt"]);
        let o = lauf(c)?;
        if !o.status.success() {
            return Err(erklaere(&text(if o.stderr.is_empty() { &o.stdout } else { &o.stderr })));
        }
        neu = true;
    }
    if ruf(repo, &["rev-parse", "--verify", "-q", "HEAD"]).is_err() {
        return Err("Es gibt noch nichts zum Hochladen.".into());
    }
    let mut hinweis = Value::Null;
    for versuch in 0..3 {
        let dort = !ruf(repo, &["ls-remote", "--heads", "origin", &format!("refs/heads/{zweig}")]).map_err(|e| erklaere(&e))?.is_empty();
        if dort {
            let mut c = git(Some(repo), false);
            c.args(["pull", "--rebase", "--autostash", "origin", &zweig]);
            let o = lauf(c)?;
            let alles = format!("{}\n{}", text(&o.stdout), text(&o.stderr));
            if !o.status.success() {
                let dateien = ruf(repo, &["diff", "--name-only", "--diff-filter=U"]).unwrap_or_default();
                if mitten_drin(repo) {
                    ruf(repo, &["rebase", "--abort"]).map_err(|e| format!("Der Abgleich blieb stecken und liess sich nicht zurücknehmen: {e}"))?;
                }
                if !dateien.is_empty() || alles.contains("CONFLICT") {
                    return Err(format!(
                        "Auf GitHub wurde dieselbe Stelle geändert wie hier:\n{dateien}\nIch habe den Abgleich abgebrochen. Dein Stand ist vollständig auf dem PC, auf GitHub wurde nichts überschrieben. Lies die Fassung auf GitHub, übernimm hier, was du brauchst, und löse den Konflikt im Terminal mit «git pull --rebase»."
                    ));
                }
                return Err(erklaere(&text(&o.stderr)));
            }
            if alles.contains("Applying autostash resulted in conflicts") {
                hinweis = json!("Änderungen ausserhalb von inhalt/ passten nicht mehr zum neuen Stand. Sie liegen sicher im Stash («git stash list»).");
            }
        }
        match ruf(repo, &["push", "-u", "origin", &format!("HEAD:refs/heads/{zweig}")]) {
            Ok(_) => return Ok(json!({ "neu": neu, "hinweis": hinweis, "commit": ruf(repo, &["rev-parse", "--short", "HEAD"]).unwrap_or_default() })),
            // jemand war schneller: nochmals holen
            Err(e) if versuch < 2 && (e.contains("fetch first") || e.contains("non-fast-forward") || e.contains("cannot lock ref")) => continue,
            Err(e) => return Err(erklaere(&e)),
        }
    }
    unreachable!()
}

pub fn klone(url: &str, ziel: &Path) -> Result<(), String> {
    let mut c = git(None, false);
    c.args(["clone", "--", url]).arg(ziel);
    let o = lauf(c)?;
    if o.status.success() { Ok(()) } else { Err(erklaere(&text(&o.stderr))) }
}
