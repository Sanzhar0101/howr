# Сервер для проверки Howr с телефона в домашнем Wi-Fi: python serve.py
# Говорит браузеру не запоминать файлы, чтобы после каждой правки открывалась свежая версия.
import http.server, os

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

os.chdir(os.path.dirname(os.path.abspath(__file__)))
http.server.ThreadingHTTPServer(('0.0.0.0', 5520), NoCache).serve_forever()
