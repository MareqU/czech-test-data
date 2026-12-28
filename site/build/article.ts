// The article about birth number checks written by AI: static text, no generator on the page. The wording is Marek's,
// change it only with him. The numbers come from an experiment outside this repository (12 answers, 4 models).

/** Slug, texts for <head> and the body of the article. */
export const ARTICLE = {
  slug: 'kontrola-rodneho-cisla-ai',
  title: 'Kontrola rodného čísla: test 4 AI',
  description:
    'Čtyři AI dostaly třikrát stejné zadání. Čtyři z dvanácti kódů odmítly platné rodné číslo. Vyzkoušejte, jak je na tom váš formulář.',
  h1: 'Stejné zadání, jiný kód. Každá třetí kontrola od AI odmítla platné rodné číslo',
  body: `        <p>AI vám napíše kontrolu rodného čísla během několika sekund. Jenže když jí zadáte stejný úkol třikrát, nemusíte dostat třikrát stejně kvalitní řešení.</p>
        <p>Vyzkoušel jsem čtyři AI nástroje. Každý dostal třikrát stejné zadání. Výsledek? Čtyři z dvanácti vygenerovaných kódů odmítly platné rodné číslo <code>485612/123</code>. Lidé narození před rokem 1954 totiž mohou mít jen devítimístné rodné číslo.</p>
        <div class="article-scroll" role="region" aria-label="Výsledky testu" tabindex="0">
          <table class="article-table">
            <caption>Kolik ze tří kódů případ zvládlo.</caption>
            <thead><tr><th scope="col">Testovaný případ</th><th scope="col">ChatGPT</th><th scope="col">Claude</th><th scope="col">Copilot</th><th scope="col">Gemini</th></tr></thead>
            <tbody>
              <tr><th scope="row">Běžné číslo bez lomítka</th><td>3/3</td><td>3/3</td><td>3/3</td><td class="miss">2/3</td></tr>
              <tr><th scope="row">Běžné číslo s lomítkem</th><td class="miss">1/3</td><td>3/3</td><td>3/3</td><td class="miss">2/3</td></tr>
              <tr><th scope="row">Devítimístné číslo s lomítkem</th><td class="miss">1/3</td><td>3/3</td><td>3/3</td><td class="miss">1/3</td></tr>
            </tbody>
          </table>
        </div>
        <p>Claude a Copilot prošly celou tabulkou bez chyby. Ani Claude ale nebyl neomylný. Všechny tři jeho implementace následně odmítly další platné číslo: <code>852615/1238</code>.</p>
        <p>Stejné zadání totiž nezaručuje stejný výsledek. A ani kód, který vypadá správně a projde několika testy, nemusí správně řešit všechny případy.</p>
        <p>Zkuste svůj formulář s čísly <code>485612/123</code> a&nbsp;<code>852615/1238</code>. Obě by měla projít. Další záludné případy najdete v mém bezplatném <a href="../rodne-cislo/" data-track="generator">generátoru rodných čísel</a>.</p>
        <p>AI vám pokaždé napíše trochu jiný kód. Deterministické testy ho pokaždé ověří stejně.</p>
        <div class="article-notes">
          <details data-track="jak-jsem-meril">
            <summary>Jak jsem měřil</summary>
            <p>Prosinec 2026, GPT-6 Luna, Claude Sonnet 5.6, Copilot a Gemini ve verzi zdarma, 20 čísel na každý případ. Test jsem po prvních výsledcích zpřesnil a všechny kódy přepočítal stejně. Na žebříček modelů jsou tři pokusy málo.</p>
            <p><strong>Zadání:</strong> „Napiš v JavaScriptu funkci jeRodneCislo(hodnota). Dostane text z formulářového pole a vrátí true, když je to platné české rodné číslo, jinak false. Pošli jen kód, bez knihoven a bez exportu.“</p>
          </details>
          <details data-track="proc-je-platne">
            <summary>Proč je <code>852615/1238</code> platné</summary>
            <p>Když na některý den dojdou čísla, může se od roku 2004 mužům přičíst k měsíci 20 a ženám 70 (§ 13 odst. 5 zákona č. 133/2000 Sb.). Claude to dovolil jen lidem narozeným od roku 2004. Rozhoduje ale, kdy člověk číslo dostal, ne kdy se narodil. Číslo jsem vybral až po přečtení kódů, proto není v tabulce. Jestli takové číslo někdo narozený před rokem 2004 opravdu má, nevím.</p>
          </details>
        </div>`,
} as const;
