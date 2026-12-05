from pathlib import Path
import json,tempfile,unittest
from summarize_http_metrics import summarize

class Summary(unittest.TestCase):
    def test_counts_percentiles_privacy(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/"log";records=[]
            for i in range(1,21):
                records.append({"type":"gmto_liveboard_http_v1","operation":"save","status":409 if i==20 else 200,"elapsed_ms":i*10,"sample_percent":10})
            records.append({"type":"gmto_liveboard_http_v1","operation":"save","status":None,"elapsed_ms":210,"sample_percent":10})
            records.append({**records[0],"private":"SECRET"})
            p.write_text("unrelated secret fictional log\n"+"\n".join("[date] "+json.dumps(r,separators=(",",":")) for r in records))
            o=summarize(p);s=o["operations"]["save"]
            self.assertEqual(s["sample_count"],21);self.assertEqual(s["p95_ms"],200);self.assertEqual(s["sampled_status_counts"],{"200":19,"409":1,"unknown_exception":1})
            self.assertEqual(o["invalid_metric_lines"],1);self.assertNotIn("SECRET",str(o));self.assertNotIn("fictional",str(o))
    def test_invalid_values_not_printed(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/"log";p.write_text('{"type":"gmto_liveboard_http_v1","operation":"PRIVATE","status":200,"elapsed_ms":10,"sample_percent":10}')
            o=summarize(p);self.assertEqual(o["invalid_metric_lines"],1);self.assertFalse(o["operations"]);self.assertNotIn("PRIVATE",str(o))
if __name__=="__main__":unittest.main(verbosity=2)
