import unittest
import tempfile
from pathlib import Path
from lab import intent, response
from policy import allowed
class LabTest(unittest.TestCase):
    def test_health(self): self.assertEqual(response("/health"),(200,{"status":"ok","version":"0.1.0","environment":"lab"}))
    def test_marker(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"marker.txt"
            self.assertEqual(response("/marker",p)[0],404)
            p.write_text("test data",encoding="utf-8")
            self.assertEqual(response("/marker",p),(200,{"marker":"test data"}))
            p.write_text("x"*257,encoding="utf-8")
            self.assertEqual(response("/marker",p)[0],409)
    def test_root(self): self.assertEqual(response("/")[0],200)
    def test_unknown_path(self): self.assertEqual(response("/private")[0],404)
    def test_known(self): self.assertEqual(intent("  MOSTRA  estat ")["action"],"read_status")
    def test_unknown(self): self.assertEqual(intent("esborra tot")["result"],"denied_unknown")
    def test_no_execution(self): self.assertFalse(intent("mostra estat")["executed"])
    def test_reader(self): self.assertTrue(allowed("reader","lector","read"))
    def test_reader_no_write(self): self.assertFalse(allowed("reader","lector","propose"))
    def test_editor(self): self.assertTrue(allowed("e","editor","propose"))
    def test_editor_no_approval(self): self.assertFalse(allowed("e","editor","approve",proposal_author="p"))
    def test_self_review(self): self.assertFalse(allowed("e","revisor","approve",proposal_author="e"))
    def test_independent_review(self): self.assertTrue(allowed("r","revisor","approve",proposal_author="e"))
    def test_activation_unapproved(self): self.assertFalse(allowed("o","operador","activate"))
    def test_activation_approved(self): self.assertTrue(allowed("o","operador","activate",approved=True))
    def test_revoked(self): self.assertFalse(allowed("r","revisor","read",revoked=True))
    def test_unknown_role(self): self.assertFalse(allowed("x","admin","activate",approved=True))
if __name__ == "__main__": unittest.main()
