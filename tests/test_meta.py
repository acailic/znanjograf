import unittest

from zg import meta, paths


class HeadMarkupTest(unittest.TestCase):
    ORIGIN = paths.SITE_ORIGIN

    def test_latin_page_links(self):
        head = meta.head_markup("mapa/index.html", "Znanjograf — mapa znanja", "Opis mape.", "lat", self.ORIGIN)
        self.assertIn('<meta name="description" content="Opis mape.">', head)
        self.assertIn(f'<link rel="canonical" href="{self.ORIGIN}/mapa/">', head)
        self.assertIn(f'<link rel="alternate" hreflang="sr-Latn" href="{self.ORIGIN}/mapa/">', head)
        self.assertIn(f'<link rel="alternate" hreflang="sr-Cyrl" href="{self.ORIGIN}/cir/mapa/">', head)
        self.assertIn(f'<link rel="alternate" hreflang="x-default" href="{self.ORIGIN}/cir/mapa/">', head)
        self.assertIn('property="og:locale" content="sr_RS"', head)
        self.assertIn('property="og:title" content="Znanjograf — mapa znanja"', head)

    def test_every_page_points_at_the_share_card(self):
        head = meta.head_markup("mapa/index.html", "Znanjograf — mapa znanja", "Opis mape.", "lat", self.ORIGIN)
        image = f"{self.ORIGIN}/assets/og-card.jpg"
        self.assertIn(f'<meta property="og:image" content="{image}">', head)
        self.assertIn('<meta property="og:image:width" content="1200">', head)
        self.assertIn('<meta property="og:image:height" content="630">', head)
        self.assertIn('<meta name="twitter:card" content="summary_large_image">', head)
        self.assertIn('<meta name="twitter:title" content="Znanjograf — mapa znanja">', head)
        self.assertIn('<meta name="twitter:description" content="Opis mape.">', head)
        self.assertIn(f'<meta name="twitter:image" content="{image}">', head)

    def test_the_cyrillic_page_points_at_the_same_share_card(self):
        head = meta.head_markup("mapa/index.html", "Знањограф", "Опис мапе.", "cyr", self.ORIGIN)
        self.assertIn(f'<meta property="og:image" content="{self.ORIGIN}/assets/og-card.jpg">', head)
        self.assertIn('<meta name="twitter:title" content="Знањограф">', head)

    def test_cyrillic_page_is_canonical_to_the_mirror(self):
        head = meta.head_markup("mapa/index.html", "Знањограф", "Опис мапе.", "cyr", self.ORIGIN)
        self.assertIn(f'<link rel="canonical" href="{self.ORIGIN}/cir/mapa/">', head)
        self.assertIn('property="og:locale" content="sr_Cyrl_RS"', head)

    def test_root_keeps_the_trailing_slash(self):
        head = meta.head_markup("index.html", "Znanjograf", "Opis.", "lat", self.ORIGIN)
        self.assertIn(f'href="{self.ORIGIN}/"', head)
        self.assertIn(f'href="{self.ORIGIN}/cir/"', head)

    def test_a_canonical_override_replaces_the_pages_own_address(self):
        head = meta.head_markup("tema/mat-staro/index.html", "Staro", "Opis.", "lat", self.ORIGIN,
                                canonical=f"{self.ORIGIN}/tema/mat-novo/", alternates=False)
        self.assertIn(f'<link rel="canonical" href="{self.ORIGIN}/tema/mat-novo/">', head)
        self.assertIn(f'property="og:url" content="{self.ORIGIN}/tema/mat-novo/"', head)
        self.assertNotIn("hreflang", head)

    def test_no_canonical_override_drops_the_link_but_keeps_the_pages_og_url(self):
        head = meta.head_markup("tema/mat-staro/index.html", "Staro", "Opis.", "lat", self.ORIGIN,
                                canonical="", alternates=False)
        self.assertNotIn('rel="canonical"', head)
        self.assertIn(f'property="og:url" content="{self.ORIGIN}/tema/mat-staro/"', head)
        self.assertNotIn("hreflang", head)

    def test_values_are_escaped(self):
        head = meta.head_markup("index.html", 'A "B" & C', "d & d", "lat", self.ORIGIN)
        self.assertIn("A &quot;B&quot; &amp; C", head)
        self.assertIn("d &amp; d", head)

    def test_jsonld_keeps_machine_values_and_transliterates_the_rest(self):
        payload = {"@type": "WebSite", "url": f"{self.ORIGIN}/", "name": "Mapa", "inLanguage": "sr-Latn"}
        head = meta.head_markup("index.html", "t", "d", "cyr", self.ORIGIN, payload, lambda value: "X" if value == "Mapa" else value)
        self.assertIn('"@type":"WebSite"', head)
        self.assertIn(f'"url":"{self.ORIGIN}/"', head)
        self.assertIn('"inLanguage":"sr-Latn"', head)
        self.assertIn('"name":"X"', head)
        self.assertIn('<script type="application/ld+json">', head)

    def test_the_cyrillic_pages_point_the_jsonld_at_the_mirror(self):
        payload = meta.jsonld_page(self.ORIGIN, "cyr", "Знањограф", "Опис.")
        self.assertEqual(payload["@graph"][0]["url"], f"{self.ORIGIN}/cir/")
        self.assertEqual(payload["@graph"][1]["url"], f"{self.ORIGIN}/cir/o-projektu/")

    def test_page_ids(self):
        self.assertEqual(meta.page_id("index.html"), "home")
        self.assertEqual(meta.page_id("o-projektu/index.html"), "about")
        self.assertEqual(meta.page_id("greske/index.html"), "notebook")
        self.assertEqual(meta.page_id("zavrsni/index.html"), "zavrsni")
        self.assertIsNone(meta.page_id("tema/mat-x/index.html"))

    def test_the_landing_and_about_pages_carry_the_site_and_the_dataset(self):
        home = meta.jsonld_page(self.ORIGIN, "lat", "Znanjograf", "Opis.")
        about = meta.jsonld_page(self.ORIGIN, "lat", "Znanjograf", "Opis.")
        self.assertEqual(home["@graph"][0]["@type"], "WebSite")
        self.assertEqual(home["@graph"][1]["@type"], "Dataset")
        self.assertEqual(about["@graph"][1]["@type"], "Dataset")
        self.assertEqual(about["@graph"][1]["license"], "https://creativecommons.org/licenses/by/4.0/")


class PlainSummaryTest(unittest.TestCase):
    def test_a_short_summary_is_kept_as_it_is(self):
        self.assertEqual(meta.plain_summary("Kratak opis teme."), "Kratak opis teme.")

    def test_a_long_summary_is_cut_at_a_word_and_ends_with_an_ellipsis(self):
        text = meta.plain_summary("reč " * 60)
        self.assertLessEqual(len(text), 111)
        self.assertTrue(text.endswith("…"))
        self.assertNotIn("  ", text)

    def test_punctuation_before_the_cut_does_not_survive_the_ellipsis(self):
        text = meta.plain_summary("Prva rečenica ide dalje, " + "reč " * 60)
        self.assertNotIn(", …", text)
        self.assertTrue(text.endswith("…"))

    def test_math_is_flattened_to_plain_text(self):
        self.assertEqual(meta.plain_summary("Deo $\\frac{1}{4}$ celine."), "Deo 1/4 celine.")
        self.assertEqual(meta.plain_summary("Množi $2 \\cdot 3$."), "Množi 2 · 3.")

    def test_no_dollar_or_backslash_survives(self):
        text = meta.plain_summary("Znakovi $<$, $>$ i $=$ uz $x^2$ i $\\frac{a}{b}$.")
        self.assertNotIn("$", text)
        self.assertNotIn("\\", text)

    def test_two_calls_give_the_same_text(self):
        summary = "Poređenje brojeva do 100 pomoću znakova $<$, $>$ i $=$."
        self.assertEqual(meta.plain_summary(summary), meta.plain_summary(summary))


if __name__ == "__main__":
    unittest.main()