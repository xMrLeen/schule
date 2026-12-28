//! Dateien im Repo. Nur `inhalt/` und `privat/`, nur bekannte Endungen, nie ausserhalb.
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use serde_json::{Value, json};

const ENDUNGEN: &[&str] = &["md", "json", "svg", "png", "jpg", "jpeg", "webp", "gif", "pdf", "pptx", "docx", "xlsx", "txt"];

pub fn ist_repo(p: &Path) -> bool {
    p.join("inhalt/seite.json").is_file() && p.join(".git").exists()
}

/// Vom Ordner der exe aufwärts, dann der zuletzt benutzte.
pub fn finde(start: Option<&Path>, zuletzt: Option<&str>) -> Option<PathBuf> {
    if let Some(p) = start.and_then(|s| s.ancestors().find(|p| ist_repo(p))) {
        return Some(p.to_path_buf());
    }
    zuletzt.map(PathBuf::from).filter(|p| ist_repo(p))
}

fn teil_ok(t: &str) -> bool {
    let stamm = t.split('.').next().unwrap_or("").trim().to_ascii_uppercase();
    let reserviert = matches!(stamm.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || (stamm.len() == 4 && (stamm.starts_with("COM") || stamm.starts_with("LPT")) && stamm.as_bytes()[3].is_ascii_digit());
    !t.is_empty() && !t.starts_with('.') && !t.ends_with(['.', ' ']) && !reserviert && !t.chars().any(|c| c.is_control() || "\\:*?\"<>|".contains(c))
}

/// Prüft einen Pfad der Oberfläche («inhalt/m129/switching.md») und gibt den echten zurück.
pub fn pfad(repo: &Path, rel: &str, ordner: bool) -> Result<PathBuf, String> {
    let nein = || format!("Dieser Pfad ist nicht erlaubt: {rel}");
    let teile: Vec<&str> = rel.split('/').collect();
    if teile.len() < 2 || !matches!(teile[0], "inhalt" | "privat") || !teile.iter().all(|t| teil_ok(t)) {
        return Err(nein());
    }
    let ziel = teile.iter().fold(repo.to_path_buf(), |p, t| p.join(t));
    if !ordner {
        let e = ziel.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase();
        if !ENDUNGEN.contains(&e.as_str()) {
            return Err(format!("Dateien mit der Endung «.{e}» nimmt der Editor nicht an."));
        }
    }
    // Verknüpfungen auflösen: der nächste vorhandene Ordner muss wirklich in inhalt/ oder privat/ liegen
    let wurzel = repo.join(teile[0]);
    if !wurzel.exists() {
        fs::create_dir_all(&wurzel).map_err(|e| e.to_string())?;
    }
    let echt = repo.canonicalize().map_err(|e| e.to_string())?.join(teile[0]);
    let da = ziel.ancestors().find(|p| p.exists()).ok_or_else(nein)?.canonicalize().map_err(|e| e.to_string())?;
    if !da.starts_with(&echt) {
        return Err(nein());
    }
    Ok(ziel)
}

fn zeit(m: &fs::Metadata) -> u64 {
    m.modified().ok().and_then(|t| t.duration_since(UNIX_EPOCH).ok()).map_or(0, |d| d.as_millis() as u64)
}
fn jetzt() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

fn sammle(ordner: &Path, rel: &str, aus: &mut Vec<Value>) {
    let Ok(liste) = fs::read_dir(ordner) else { return };
    let mut liste: Vec<_> = liste.flatten().collect();
    liste.sort_by_key(|e| e.file_name());
    for e in liste {
        let name = e.file_name().to_string_lossy().into_owned();
        let (Ok(typ), Ok(meta)) = (e.file_type(), e.metadata()) else { continue };
        if name.starts_with('.') || typ.is_symlink() {
            continue;
        }
        let pfad = format!("{rel}/{name}");
        if typ.is_dir() {
            sammle(&e.path(), &pfad, aus);
        } else {
            let text = [".md", ".json", ".svg"].iter().any(|x| name.to_lowercase().ends_with(x)) && meta.len() < 2_000_000 && rel.starts_with("inhalt");
            let text = if text { fs::read_to_string(e.path()).ok() } else { None };
            aus.push(json!({ "pfad": pfad, "groesse": meta.len(), "zeit": zeit(&meta), "text": text }));
        }
    }
}
pub fn lade(repo: &Path) -> Value {
    let mut aus = Vec::new();
    for w in ["inhalt", "privat"] {
        sammle(&repo.join(w), w, &mut aus);
    }
    Value::Array(aus)
}

fn schreibe(ziel: &Path, bytes: &[u8]) -> Result<(), String> {
    let ordner = ziel.parent().ok_or("kein Ordner")?;
    fs::create_dir_all(ordner).map_err(|e| e.to_string())?;
    let neben = ordner.join(format!(".kse-{}.tmp", jetzt()));
    fs::write(&neben, bytes).and_then(|_| fs::rename(&neben, ziel)).map_err(|e| {
        let _ = fs::remove_file(&neben);
        format!("Speichern ging nicht: {e}")
    })
}

/// `vorher` ist der Stand, den die Oberfläche kennt (null = Datei war nicht da). Ist auf der Platte etwas anderes, wird nichts überschrieben.
pub fn schreib(repo: &Path, rel: &str, text: &str, vorher: Option<&Value>) -> Result<(), String> {
    let ziel = pfad(repo, rel, false)?;
    if let Some(v) = vorher {
        let da = fs::read_to_string(&ziel).ok();
        if da.as_deref() != v.as_str() && da.as_deref() != Some(text) {
            return Err("KONFLIKT".into());
        }
    }
    schreibe(&ziel, text.as_bytes())
}

/// Neue Datei; gibt es den Namen schon, bekommt sie eine Nummer. Gibt den Pfad zurück.
pub fn lege_ab(repo: &Path, rel: &str, bytes: &[u8]) -> Result<String, String> {
    let (vor, endung) = rel.rsplit_once('.').ok_or("Die Datei hat keine Endung.")?;
    for n in 1..1000 {
        let name = if n == 1 { rel.to_string() } else { format!("{vor}-{n}.{endung}") };
        let ziel = pfad(repo, &name, false)?;
        if !ziel.exists() {
            schreibe(&ziel, bytes)?;
            return Ok(name);
        }
        if fs::read(&ziel).is_ok_and(|b| b == bytes) {
            return Ok(name); // genau diese Datei ist schon da
        }
    }
    Err("Zu viele Dateien mit diesem Namen.".into())
}

pub fn verschieb(repo: &Path, von: &str, nach: &str) -> Result<(), String> {
    let (a, b) = (pfad(repo, von, false)?, pfad(repo, nach, false)?);
    if !a.is_file() {
        return Err(format!("{von} gibt es nicht mehr."));
    }
    if b.exists() {
        return Err(format!("{nach} gibt es schon."));
    }
    fs::create_dir_all(b.parent().unwrap()).map_err(|e| e.to_string())?;
    fs::rename(a, b).map_err(|e| e.to_string())
}

fn kopiere(a: &Path, b: &Path) -> std::io::Result<()> {
    if a.is_dir() {
        fs::create_dir_all(b)?;
        for e in fs::read_dir(a)? {
            let e = e?;
            kopiere(&e.path(), &b.join(e.file_name()))?;
        }
        Ok(())
    } else {
        fs::copy(a, b).map(|_| ())
    }
}
fn trage(a: &Path, b: &Path) -> Result<(), String> {
    if let Some(o) = b.parent() {
        fs::create_dir_all(o).map_err(|e| e.to_string())?;
    }
    if fs::rename(a, b).is_ok() {
        return Ok(());
    }
    // anderes Laufwerk: erst kopieren, dann löschen
    if let Err(e) = kopiere(a, b) {
        let _ = if b.is_dir() { fs::remove_dir_all(b) } else { fs::remove_file(b) };
        return Err(format!("Verschieben ging nicht: {e}"));
    }
    if a.is_dir() { fs::remove_dir_all(a) } else { fs::remove_file(a) }.map_err(|e| e.to_string())
}

/// Löschen heisst: in den Papierkorb des Editors verschieben.
pub fn loesch(repo: &Path, korb: &Path, rel: &str) -> Result<String, String> {
    let ordner = !rel.rsplit('/').next().unwrap_or("").contains('.');
    let a = pfad(repo, rel, ordner)?;
    if !a.exists() {
        return Err(format!("{rel} gibt es nicht mehr."));
    }
    let mut n = jetzt();
    while korb.join(n.to_string()).exists() {
        n += 1;
    }
    let id = n.to_string();
    trage(&a, &korb.join(&id).join("daten"))?;
    let info = json!({ "id": id, "pfad": rel, "repo": repo.to_string_lossy(), "zeit": jetzt() });
    fs::write(korb.join(&id).join("info.json"), info.to_string()).map_err(|e| e.to_string())?;
    Ok(id)
}
pub fn papierkorb(repo: &Path, korb: &Path) -> Vec<Value> {
    let mut v: Vec<Value> = fs::read_dir(korb)
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|e| serde_json::from_str::<Value>(&fs::read_to_string(e.path().join("info.json")).ok()?).ok())
        .filter(|i| i["repo"].as_str() == Some(&*repo.to_string_lossy()))
        .collect();
    v.sort_by_key(|i| std::cmp::Reverse(i["zeit"].as_u64()));
    v
}
pub fn zurueck(repo: &Path, korb: &Path, id: &str) -> Result<String, String> {
    if id.is_empty() || !id.bytes().all(|b| b.is_ascii_digit()) {
        return Err("Unbekannter Eintrag.".into());
    }
    let info: Value = fs::read_to_string(korb.join(id).join("info.json")).ok().and_then(|s| serde_json::from_str(&s).ok()).ok_or("Der Eintrag ist nicht mehr im Papierkorb.")?;
    let rel = info["pfad"].as_str().unwrap_or("").to_string();
    let daten = korb.join(id).join("daten");
    let ziel = pfad(repo, &rel, daten.is_dir())?;
    if ziel.exists() {
        return Err(format!("{rel} gibt es schon wieder."));
    }
    trage(&daten, &ziel)?;
    let _ = fs::remove_dir_all(korb.join(id));
    Ok(rel)
}
/// Nach 60 Tagen wird der Papierkorb geleert.
pub fn raeume_auf(korb: &Path) {
    let alt = jetzt().saturating_sub(60 * 24 * 3_600_000);
    for e in fs::read_dir(korb).into_iter().flatten().flatten() {
        if e.file_name().to_string_lossy().parse::<u64>().is_ok_and(|t| t < alt) {
            let _ = fs::remove_dir_all(e.path());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn probe(name: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("kse-test-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&p);
        fs::create_dir_all(p.join("inhalt/m1")).unwrap();
        fs::create_dir_all(p.join(".git")).unwrap();
        fs::write(p.join("inhalt/seite.json"), "{}").unwrap();
        p
    }

    #[test]
    fn pfadschutz() {
        let r = probe("pfad");
        for gut in ["inhalt/m1/a.md", "inhalt/neu/quellen/Skript 1 & 2.pdf", "privat/m1/Übung.docx"] {
            assert!(pfad(&r, gut, false).is_ok(), "{gut}");
        }
        for boese in [
            "a.md", "inhalt", "kern/markdown.mjs", "../inhalt/a.md", "inhalt/../kern/a.md", "inhalt/m1/../../x.md", "inhalt\\..\\x.md", "C:/x.md", "inhalt/C:/x.md",
            "inhalt/a.md:strom.md", "inhalt//a.md", "/inhalt/a.md", "inhalt/.git/x.md", "inhalt/m1/x.exe", "inhalt/m1/x.html", "inhalt/m1/x.md.", "inhalt/nul.md", "inhalt/m1/com1.md", "inhalt/m1/ohne",
        ] {
            assert!(pfad(&r, boese, false).is_err(), "{boese}");
        }
        fs::remove_dir_all(r).unwrap();
    }

    #[test]
    fn verknuepfung_fuehrt_nicht_hinaus() {
        let r = probe("junction");
        let draussen = probe("draussen");
        let ok = std::process::Command::new("cmd").args(["/c", "mklink", "/J"]).arg(r.join("inhalt\\link")).arg(&draussen).output().unwrap();
        assert!(ok.status.success());
        assert!(pfad(&r, "inhalt/link/a.md", false).is_err());
        fs::remove_dir(r.join("inhalt/link")).unwrap();
        fs::remove_dir_all(r).unwrap();
        fs::remove_dir_all(draussen).unwrap();
    }

    #[test]
    fn schreiben_loeschen_zurueckholen() {
        let r = probe("schreib");
        let korb = r.join("korb");
        schreib(&r, "inhalt/m1/a.md", "eins", Some(&Value::Null)).unwrap();
        assert_eq!(schreib(&r, "inhalt/m1/a.md", "zwei", Some(&Value::Null)).unwrap_err(), "KONFLIKT");
        schreib(&r, "inhalt/m1/a.md", "zwei", Some(&json!("eins"))).unwrap();
        assert_eq!(lege_ab(&r, "inhalt/m1/a.md", b"drei").unwrap(), "inhalt/m1/a-2.md");
        assert_eq!(lege_ab(&r, "inhalt/m1/a.md", b"zwei").unwrap(), "inhalt/m1/a.md");
        let id = loesch(&r, &korb, "inhalt/m1").unwrap();
        assert!(!r.join("inhalt/m1").exists());
        assert_eq!(papierkorb(&r, &korb).len(), 1);
        assert_eq!(zurueck(&r, &korb, &id).unwrap(), "inhalt/m1");
        assert_eq!(fs::read_to_string(r.join("inhalt/m1/a.md")).unwrap(), "zwei");
        assert!(zurueck(&r, &korb, "../x").is_err());
        assert!(loesch(&r, &korb, "inhalt").is_err());
        fs::remove_dir_all(r).unwrap();
    }

    #[test]
    fn repo_finden() {
        let r = probe("finden");
        let tief = r.join("editor/dist");
        fs::create_dir_all(&tief).unwrap();
        assert_eq!(finde(Some(&tief), None).unwrap(), r);
        assert!(finde(Some(&std::env::temp_dir()), Some("C:/gibt/es/nicht")).is_none());
        fs::remove_dir_all(r).unwrap();
    }
}
