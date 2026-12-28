//! Was der Editor sich merken muss, verschlüsselt für dieses Windows-Konto (DPAPI), und der zweite Faktor (TOTP, RFC 6238).
use std::fs;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

use hmac::{Hmac, KeyInit, Mac};
use serde_json::{Value, json};
use windows::Win32::Foundation::{HLOCAL, LocalFree};
use windows::Win32::Security::Cryptography::{CRYPT_INTEGER_BLOB, CRYPTPROTECT_UI_FORBIDDEN, CryptProtectData, CryptUnprotectData};
use windows::core::PCWSTR;

pub fn sekunden() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs())
}

fn blob(b: &[u8]) -> CRYPT_INTEGER_BLOB {
    CRYPT_INTEGER_BLOB { cbData: b.len() as u32, pbData: b.as_ptr() as *mut u8 }
}
fn dpapi(ein: &[u8], zu: bool) -> Option<Vec<u8>> {
    let (daten, zusatz, mut aus) = (blob(ein), blob(b"Kite School Editor"), CRYPT_INTEGER_BLOB::default());
    unsafe {
        if zu {
            CryptProtectData(&daten, PCWSTR::null(), Some(&zusatz), None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut aus).ok()?;
        } else {
            CryptUnprotectData(&daten, None, Some(&zusatz), None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut aus).ok()?;
        }
        let v = std::slice::from_raw_parts(aus.pbData, aus.cbData as usize).to_vec();
        LocalFree(Some(HLOCAL(aus.pbData.cast())));
        Some(v)
    }
}
pub fn merke(datei: &PathBuf, v: &Value) -> Result<(), String> {
    let zu = dpapi(v.to_string().as_bytes(), true).ok_or("Windows konnte die Daten nicht verschlüsseln.")?;
    if let Some(o) = datei.parent() {
        fs::create_dir_all(o).map_err(|e| e.to_string())?;
    }
    let neben = datei.with_extension("tmp");
    fs::write(&neben, zu).and_then(|_| fs::rename(neben, datei)).map_err(|e| e.to_string())
}
pub fn erinnere(datei: &PathBuf) -> Option<Value> {
    serde_json::from_slice(&dpapi(&fs::read(datei).ok()?, false)?).ok()
}

pub fn hotp(geheim: &[u8], zaehler: u64, stellen: u32) -> u32 {
    let mut m = Hmac::<sha1::Sha1>::new_from_slice(geheim).expect("jede Länge geht");
    m.update(&zaehler.to_be_bytes());
    let h = m.finalize().into_bytes();
    let o = (h[19] & 15) as usize;
    (u32::from_be_bytes([h[o], h[o + 1], h[o + 2], h[o + 3]]) & 0x7fff_ffff) % 10u32.pow(stellen)
}
pub fn base32(b: &[u8]) -> String {
    let (mut aus, mut puffer, mut bits) = (String::new(), 0u32, 0);
    for x in b {
        puffer = (puffer << 8) | *x as u32;
        bits += 8;
        while bits >= 5 {
            bits -= 5;
            aus.push(b"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[(puffer >> bits & 31) as usize] as char);
        }
    }
    if bits > 0 {
        aus.push(b"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[(puffer << (5 - bits) & 31) as usize] as char);
    }
    aus
}

/// Zweiter Faktor. Liegt als `zweiter-faktor.bin` im Datenordner; die Fehlversuche stehen mit darin, ein Neustart setzt sie nicht zurück.
pub struct Faktor {
    datei: PathBuf,
    neu: Option<Vec<u8>>,
    pub offen: bool,
}

impl Faktor {
    pub fn new(datei: PathBuf) -> Self {
        Self { datei, neu: None, offen: false }
    }
    /// Eine Datei, die sich nicht entschlüsseln lässt, zählt als eingeschaltet: lieber zu als offen.
    pub fn an(&self) -> bool {
        self.datei.exists()
    }
    pub fn gesperrt(&self) -> bool {
        self.an() && !self.offen
    }
    pub fn beginne(&mut self) -> Result<Value, String> {
        if self.an() {
            return Err("Der zweite Faktor ist schon eingeschaltet.".into());
        }
        let mut g = vec![0u8; 20];
        getrandom::fill(&mut g).map_err(|e| e.to_string())?;
        let s = base32(&g);
        self.neu = Some(g);
        Ok(json!({ "geheim": s, "uri": format!("otpauth://totp/Kite%20School%20Editor?secret={s}&issuer=Kite%20School%20Editor") }))
    }
    pub fn schalte_ein(&mut self, code: &str, t: u64) -> Result<(), String> {
        let g = self.neu.clone().ok_or("Fang nochmals mit dem QR-Code an.")?;
        let schritt = passt(&g, code, t, 0).ok_or("Der Code stimmt nicht. Prüfe, ob die Uhr des Handys richtig geht.")?;
        merke(&self.datei, &json!({ "geheim": g, "schritt": schritt, "fehler": 0, "bis": 0 }))?;
        (self.neu, self.offen) = (None, true);
        Ok(())
    }
    pub fn pruefe(&mut self, code: &str, t: u64) -> Result<(), String> {
        let mut v = erinnere(&self.datei).ok_or("Der gespeicherte zweite Faktor lässt sich auf diesem Windows-Konto nicht lesen. Wie du ihn zurücksetzt, steht im README des Editors.")?;
        let bis = v["bis"].as_u64().unwrap_or(0);
        if t < bis {
            return Err(format!("Zu viele falsche Codes. Warte noch {} Sekunden.", bis - t));
        }
        let g: Vec<u8> = v["geheim"].as_array().into_iter().flatten().filter_map(|b| b.as_u64().map(|b| b as u8)).collect();
        if let Some(s) = passt(&g, code, t, v["schritt"].as_u64().unwrap_or(0)) {
            (v["schritt"], v["fehler"], v["bis"]) = (json!(s), json!(0), json!(0));
            merke(&self.datei, &v)?;
            self.offen = true;
            return Ok(());
        }
        let f = v["fehler"].as_u64().unwrap_or(0) + 1;
        let warte = if f < 5 { 0 } else { 30u64 << (f - 5).min(7) };
        (v["fehler"], v["bis"]) = (json!(f), json!(t + warte));
        merke(&self.datei, &v)?;
        Err(if warte > 0 { format!("Zu viele falsche Codes. Warte {warte} Sekunden.") } else { "Der Code stimmt nicht.".into() })
    }
    pub fn schalte_aus(&mut self, code: &str, t: u64) -> Result<(), String> {
        self.pruefe(code, t)?;
        fs::remove_file(&self.datei).map_err(|e| e.to_string())?;
        self.offen = false;
        Ok(())
    }
}

/// Gilt der Code für diesen Zeitschritt oder den davor/danach? Ein schon benutzter Schritt gilt nicht nochmals.
fn passt(geheim: &[u8], code: &str, t: u64, zuletzt: u64) -> Option<u64> {
    let code: String = code.chars().filter(|c| !c.is_whitespace()).collect();
    if code.len() != 6 || geheim.is_empty() {
        return None;
    }
    let s = t / 30;
    (s.saturating_sub(1)..=s + 1).filter(|n| *n > zuletzt).find(|n| format!("{:06}", hotp(geheim, *n, 6)) == code)
}

#[cfg(test)]
mod tests {
    use super::*;
    const G: &[u8] = b"12345678901234567890";

    #[test]
    fn rfc_4226_und_6238() {
        for (i, c) in [755224, 287082, 359152, 969429, 338314, 254676, 287922, 162583, 399871, 520489].iter().enumerate() {
            assert_eq!(hotp(G, i as u64, 6), *c);
        }
        for (t, c) in [(59, 94287082), (1111111109, 7081804), (1111111111, 14050471), (1234567890, 89005924), (2000000000, 69279037), (20000000000, 65353130)] {
            assert_eq!(hotp(G, t / 30, 8), c);
        }
    }
    #[test]
    fn base32_rfc_4648() {
        assert_eq!(base32(b"foobar"), "MZXW6YTBOI");
        assert_eq!(base32(G), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    }
    #[test]
    fn dpapi_hin_und_zurueck() {
        let zu = dpapi(b"geheim", true).unwrap();
        assert!(!zu.windows(6).any(|w| w == b"geheim"));
        assert_eq!(dpapi(&zu, false).unwrap(), b"geheim");
    }
    #[test]
    fn faktor_ablauf() {
        let d = std::env::temp_dir().join(format!("kse-faktor-{}.bin", std::process::id()));
        let _ = fs::remove_file(&d);
        let mut f = Faktor::new(d.clone());
        assert!(!f.gesperrt());
        f.beginne().unwrap();
        let g = f.neu.clone().unwrap();
        let code = |t: u64| format!("{:06}", hotp(&g, t / 30, 6));
        let t = 1_800_000_000;
        assert!(f.schalte_ein("000", t).is_err() && !f.an());
        f.schalte_ein(&code(t), t).unwrap();
        let mut f = Faktor::new(d.clone());
        assert!(f.gesperrt());
        assert!(f.pruefe(&code(t), t).is_err(), "derselbe Code gilt nur einmal");
        for _ in 0..3 {
            assert!(f.pruefe("abcdef", t).is_err());
        }
        assert!(f.pruefe("abcdef", t).unwrap_err().contains("30 Sekunden"));
        let mut f = Faktor::new(d.clone());
        assert!(f.pruefe(&code(t + 29), t + 29).is_err(), "die Sperre übersteht den Neustart");
        f.pruefe(&code(t + 60), t + 60).unwrap();
        assert!(!f.gesperrt());
        f.schalte_aus(&code(t + 120), t + 120).unwrap();
        assert!(!f.an());
    }
}
