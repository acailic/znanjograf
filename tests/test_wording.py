"""``zg.wording``: number agreement and grade ranges, shared by the build and the report."""

import unittest

from zg import wording


class CountWordTest(unittest.TestCase):
    def test_forms(self):
        cases = {1: "1 tema", 2: "2 teme", 4: "4 teme", 5: "5 tema", 11: "11 tema", 12: "12 tema",
                 14: "14 tema", 21: "21 tema", 22: "22 teme", 25: "25 tema", 101: "101 tema",
                 112: "112 tema", 233: "233 teme", 1040: "1 040 tema"}
        for n, expected in cases.items():
            self.assertEqual(wording.count_word(n, "tema", "teme", "tema"), expected)

    def test_other_words(self):
        self.assertEqual(wording.count_word(1, "zadatak", "zadatka", "zadataka"), "1 zadatak")
        self.assertEqual(wording.count_word(3, "zadatak", "zadatka", "zadataka"), "3 zadatka")
        self.assertEqual(wording.count_word(13, "zadatak", "zadatka", "zadataka"), "13 zadataka")
        self.assertEqual(wording.count_word(2, "grana", "grane", "grana"), "2 grane")
        self.assertEqual(wording.count_word(5, "grana", "grane", "grana"), "5 grana")


class GradesTextTest(unittest.TestCase):
    def test_moved_unchanged(self):
        every = list(range(1, 9))
        self.assertEqual(wording.grades_text([1, 2, 3, 4], every), "za 1–4. razred")
        self.assertEqual(wording.grades_text([1, 5], every), "za 1. i 5. razred")
        self.assertEqual(wording.grades_text(every, every), "za sve razrede")
        self.assertEqual(wording.grades_text([], every), "ni za jedan razred")

    def test_grade_lists_are_written_as_a_reader_would(self):
        every = [1, 2, 3, 4, 5, 6, 7, 8]
        self.assertEqual(wording.grades_text([1], every), "za 1. razred")
        self.assertEqual(wording.grades_text([1, 5], every), "za 1. i 5. razred")
        self.assertEqual(wording.grades_text([2, 3, 4, 5, 6, 7, 8], every), "za 2–8. razred")
        self.assertEqual(wording.grades_text([1, 2, 4], every), "za 1., 2. i 4. razred")
        self.assertEqual(wording.grades_text(every, every), "za sve razrede")
        self.assertEqual(wording.grades_text([], every), "ni za jedan razred")
        self.assertEqual(wording.grades_text([1, 2], every), "za 1. i 2. razred")
        self.assertEqual(wording.grades_text([1, 2, 3, 5, 6, 7], every), "za 1–3. i 5–7. razred")


if __name__ == "__main__":
    unittest.main()
