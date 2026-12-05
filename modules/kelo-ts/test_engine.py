import unittest
from unittest.mock import Mock
from tempfile import TemporaryDirectory
from engine import Engine, benchmark

class EngineTests(unittest.TestCase):
    def test_no_consent(self):
        engine = Engine.__new__(Engine)
        with self.assertRaises(PermissionError):
            engine.enroll("unused.wav")

    def test_no_enrollment(self):
        engine = Engine.__new__(Engine)
        engine.voice = None
        with self.assertRaises(PermissionError):
            engine.synthesize("Hola", "ES", "unused.wav")

    def test_benchmark_reuses_engine(self):
        engine = Mock()
        engine.synthesize.side_effect = [{"seconds": 4}, {"seconds": 1}]
        with TemporaryDirectory() as folder:
            result = benchmark(engine, ["Hola", "Adiós"], "ES", folder)
        self.assertEqual(result["cold"]["seconds"], 4)
        self.assertEqual(result["warm"][0]["seconds"], 1)
        self.assertEqual(engine.synthesize.call_count, 2)

if __name__ == "__main__":
    unittest.main()
