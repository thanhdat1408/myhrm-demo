// © Phạm Thành Đạt. Bản trình diễn phần mềm nhân sự: dữ liệu giả, chạy hoàn toàn trên máy, không gọi mạng ra ngoài.
// 27/11/2026 (YC-901): bản "Chạy ngay" mang đi được thật: dữ liệu WebView2 (ghi nhớ, cài đặt) nằm cạnh file exe
// (thư mục HRM-Demo-data), không để lại gì trong AppData. Bản cài MSI (Program Files, không ghi được) giữ chỗ mặc định.
#![windows_subsystem = "windows"]
use std::path::PathBuf;

fn portable_dir() -> Option<PathBuf> {
    let dir = std::env::current_exe().ok()?.parent()?.join("HRM-Demo-data");
    std::fs::create_dir_all(&dir).ok()?;
    let probe = dir.join(".ghi-thu");
    std::fs::write(&probe, b"1").ok()?;
    let _ = std::fs::remove_file(&probe);
    Some(dir)
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let mut w = tauri::WebviewWindowBuilder::new(app, "main", tauri::WebviewUrl::default())
                .title("Phần mềm nhân sự - Bản demo")
                .inner_size(1440.0, 900.0)
                .center()
                .resizable(true);
            if let Some(d) = portable_dir() {
                w = w.data_directory(d);
            }
            w.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("không mở được bản demo");
}
