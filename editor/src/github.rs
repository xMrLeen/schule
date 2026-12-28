//! Anmeldung: GitHub selbst prüft, wer da ist. Der Git Credential Manager macht Browser-Login und 2FA, der Editor fragt nur das Ergebnis ab.
use std::time::Duration;

use serde_json::Value;

use crate::git;

pub struct Anmeldung {
    pub login: String,
    pub id: u64,
}
pub enum Fehler {
    /// GitHub nicht erreichbar
    Offline,
    Nein(String),
}

/// «https://github.com/xMrLeen/schule.git» oder «git@github.com:xMrLeen/schule» → (Besitzer, Repo)
pub fn adresse(url: &str) -> Option<(String, String)> {
    let u = url.trim();
    let rest = if let Some(r) = u.strip_prefix("git@github.com:") {
        r
    } else {
        let ohne = u.strip_prefix("https://").or_else(|| u.strip_prefix("ssh://"))?;
        let (wirt, pfad) = ohne.split_once('/')?;
        if wirt.rsplit('@').next() != Some("github.com") {
            return None;
        }
        pfad
    };
    let rest = rest.trim_end_matches('/');
    let (b, r) = rest.strip_suffix(".git").unwrap_or(rest).split_once('/')?;
    let gut = |s: &str| !s.is_empty() && !s.starts_with('.') && s.bytes().all(|c| c.is_ascii_alphanumeric() || b"-_.".contains(&c));
    (gut(b) && gut(r)).then(|| (b.to_string(), r.to_string()))
}

fn hole(token: &str, pfad: &str) -> Result<(u16, Value), Fehler> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .tls_config(ureq::tls::TlsConfig::builder().provider(ureq::tls::TlsProvider::NativeTls).root_certs(ureq::tls::RootCerts::PlatformVerifier).build())
        .timeout_global(Some(Duration::from_secs(15)))
        .https_only(true)
        .max_redirects(0)
        .http_status_as_error(false)
        .build()
        .into();
    let mut a = agent
        .get(format!("https://api.github.com{pfad}"))
        .header("Authorization", format!("Bearer {token}"))
        .header("Accept", "application/vnd.github+json")
        .header("User-Agent", "Kite-School-Editor")
        .call()
        .map_err(|_| Fehler::Offline)?;
    let text = a.body_mut().read_to_string().map_err(|_| Fehler::Offline)?;
    Ok((a.status().as_u16(), serde_json::from_str(&text).unwrap_or(Value::Null)))
}

/// `still`: nur vorhandene Anmeldung benutzen, kein Fenster öffnen.
pub fn melde_an(besitzer: &str, repo: &str, still: bool) -> Result<Anmeldung, Fehler> {
    for versuch in 0..2 {
        let Some((name, token)) = git::zugang(still) else {
            return Err(Fehler::Nein(if still { "Noch nicht angemeldet.".into() } else { "Die Anmeldung bei GitHub wurde abgebrochen.".into() }));
        };
        let (status, wer) = hole(&token, "/user")?;
        if status == 401 {
            // abgelaufen: vergessen und einmal neu anmelden
            if !still {
                git::zugang_verwerfen(&name, &token);
                if versuch == 0 {
                    continue;
                }
            }
            return Err(Fehler::Nein("Die gespeicherte GitHub-Anmeldung ist abgelaufen. Melde dich neu an.".into()));
        }
        let login = wer["login"].as_str().unwrap_or("").to_string();
        if status != 200 || login.is_empty() {
            return Err(Fehler::Nein(format!("GitHub hat die Anmeldung nicht bestätigt (Antwort {status}).")));
        }
        if !login.eq_ignore_ascii_case(besitzer) {
            let (_, r) = hole(&token, &format!("/repos/{besitzer}/{repo}"))?;
            if r["permissions"]["push"] != true {
                return Err(Fehler::Nein(format!("{login} darf in {besitzer}/{repo} nicht schreiben.")));
            }
        }
        return Ok(Anmeldung { login, id: wer["id"].as_u64().unwrap_or(0) });
    }
    unreachable!()
}

#[cfg(test)]
mod tests {
    use super::adresse;

    #[test]
    fn repo_adresse() {
        let gut = Some(("xMrLeen".to_string(), "schule".to_string()));
        for u in [
            "https://github.com/xMrLeen/schule", "https://github.com/xMrLeen/schule.git", "https://github.com/xMrLeen/schule/", "https://xMrLeen@github.com/xMrLeen/schule.git",
            "git@github.com:xMrLeen/schule.git", "ssh://git@github.com/xMrLeen/schule.git",
        ] {
            assert_eq!(adresse(u), gut, "{u}");
        }
        for u in ["", "C:/repo.git", "https://github.com.boese.ch/a/b", "https://github.com@boese.ch/a/b", "https://github.com/nur", "https://github.com/a/b/c", "https://github.com/a/..", "http://github.com/a/b"] {
            assert_eq!(adresse(u), None, "{u}");
        }
    }
}
