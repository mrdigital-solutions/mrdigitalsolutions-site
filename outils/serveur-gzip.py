"""Petit serveur local qui imite GitHub Pages (fichiers statiques compressés en gzip), pour mesurer Lighthouse."""
import gzip, http.server, os, sys

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
COMPRESSIBLES = ('.html', '.css', '.js', '.svg', '.xml', '.txt', '.json')

class Gestion(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=RACINE, **k)

    def send_head(self):
        chemin = self.translate_path(self.path)
        if os.path.isdir(chemin):
            chemin = os.path.join(chemin, 'index.html')
        if 'gzip' in self.headers.get('Accept-Encoding', '') and chemin.endswith(COMPRESSIBLES) and os.path.isfile(chemin):
            with open(chemin, 'rb') as f:
                corps = gzip.compress(f.read())
            self.send_response(200)
            self.send_header('Content-Type', self.guess_type(chemin))
            self.send_header('Content-Encoding', 'gzip')
            self.send_header('Content-Length', str(len(corps)))
            self.end_headers()
            return __import__('io').BytesIO(corps)
        return super().send_head()

http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8854), Gestion).serve_forever()
