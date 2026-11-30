import json, random, os
CONTENT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content")

def mc(q, right, wrong, fact=None, time=20):
    rnd = random.Random(q)  # deterministisch, antwoordpositie varieert
    opts = wrong[:] ; pos = rnd.randrange(len(wrong) + 1); opts.insert(pos, right)
    d = {"type": "mc", "q": q, "options": opts, "answer": pos, "time": time}
    if fact: d["fact"] = fact
    return d

def est(q, answer, unit="", fact=None, time=30):
    d = {"type": "estimate", "q": q, "answer": answer, "unit": unit, "time": time}
    if fact: d["fact"] = fact
    return d

def task(q, host):
    return {"type": "task", "q": q, "host": host}

# ======================= FAMILIE 1 (10 spelers, 5 duo's) =======================
f1 = {
 "title": "Kerstquiz Familie 1", "subtitle": "2e kerstdag · 5 duo's",
 "theme": {"bg1": "#0e3b2e", "bg2": "#06211a", "accent": "#f2c14e", "accent2": "#d6453d"},
 "duos": [
  {"name": "Opa & Feline", "members": "Opa + Feline"},
  {"name": "Oma & Isabelle", "members": "Oma + Isabelle"},
  {"name": "Marijn & Elin", "members": "Marijn + Elin"},
  {"name": "Kathinka & Lieke", "members": "Kathinka + Lieke"},
  {"name": "Femke & Rosalie", "members": "Femke + Rosalie"},
 ],
 "rounds": [
  {"title": "Kerst op het witte doek", "intro": "Films, boeken en sneeuwpoppen", "questions": [
    mc("In welke kerstfilm wordt Kevin per ongeluk alleen thuis achtergelaten?", "Home Alone", ["Elf", "The Polar Express", "Love Actually"]),
    mc("Hoe heet het rendier met de rode neus?", "Rudolf", ["Dasher", "Blitzen", "Prancer"]),
    mc("Hoe heet de sneeuwpop in de Disneyfilm Frozen?", "Olaf", ["Frosty", "Sven", "Kristoff"]),
    mc("Hoe heet de gierigaard uit het kerstverhaal van Charles Dickens?", "Scrooge", ["Fagin", "Marley", "Gargamel"], "Het verhaal heet 'A Christmas Carol' en verscheen in 1843."),
    mc("In welke stad zoekt Buddy in de film 'Elf' zijn vader op?", "New York", ["Londen", "Chicago", "Toronto"]),
    mc("Welke animatiefilm uit 2004 speelt zich af op een magische trein naar de Noordpool?", "The Polar Express", ["Arthur Christmas", "Klaus", "Fred Claus"]),
    mc("Hoe heet het groene wezen dat in het boek van Dr. Seuss Kerst wil stelen?", "De Grinch", ["Shrek", "De Hulk", "Gollum"]),
  ]},
  {"title": "Het echte kerstverhaal", "intro": "Geschiedenis en tradities", "questions": [
    mc("In welke plaats werd Jezus volgens het kerstverhaal geboren?", "Bethlehem", ["Nazareth", "Jeruzalem", "Jericho"]),
    mc("Welk van deze was GEEN geschenk van de wijzen uit het oosten?", "Zilver", ["Goud", "Wierook", "Mirre"]),
    mc("Hoeveel zondagen telt de advent, de tijd voor Kerst?", "4", ["2", "3", "5"]),
    mc("Uit welk land komt de traditie om een versierde kerstboom in huis te zetten?", "Duitsland", ["Frankrijk", "Zweden", "Amerika"], "Die gewoonte ontstond in Duitsland, ruwweg vijfhonderd jaar geleden."),
    mc("Waar of niet waar: Coca-Cola heeft de Kerstman in het rood bedacht.", "Niet waar", ["Waar"], "De rode Kerstman bestond al voor 1931. Coca-Cola maakte hem wel wereldberoemd.", 15),
    mc("Welk feest vieren veel christenen op 6 januari?", "Driekoningen", ["Pinksteren", "Pasen", "Sint-Maarten"]),
  ]},
  {"title": "Raad het getal", "intro": "Wie zit het dichtst bij? Typ een getal.", "questions": [
    est("Hoeveel botten heeft een volwassen mens?", 206, "botten"),
    est("Hoe hoog is de Dom van Utrecht in meters?", 112, "meter", "Het is de hoogste kerktoren van Nederland."),
    est("Hoe lang is de Afsluitdijk in kilometers?", 32, "km"),
    est("Hoe hoog is de Eiffeltoren in meters, antenne meegerekend?", 330, "meter"),
    est("Hoeveel inwoners heeft Nederland? Antwoord in miljoenen.", 18, "miljoen", None),
  ]},
  {"title": "Wie kent de familie?", "intro": "Geboortedata uit Familie 1", "questions": [
    mc("Wie van deze vier is in december jarig?", "Femke", ["Marijn", "Opa", "Feline"], "Femke is op 8 december jarig."),
    mc("Wie van deze vier is na 26 december als eerste weer jarig?", "Marijn", ["Opa", "Isabelle", "Elin"], "Marijn is op 10 februari jarig, Opa op 20 februari."),
    mc("Wie is op Halloween, 31 oktober, jarig?", "Sander", ["Marijn", "Kathinka", "Femke"]),
    mc("Hoeveel familieleden zijn er in juli of augustus jarig?", "4", ["2", "3", "5"], "Kathinka, Lieke, Feline en Rosalie."),
    est("Hoeveel jaar zijn Opa en Oma samen, op 26 december 2026?", 163, "jaar", "Opa is 83 en Oma is 80."),
    est("Hoeveel jaar zit er tussen Opa en Feline, de oudste en de jongste?", 70, "jaar"),
    est("Wat is de som van de leeftijden van Lieke, Rosalie, Elin, Isabelle en Feline?", 79, "jaar", "18 + 17 + 16 + 15 + 13."),
  ]},
  {"title": "Nederland in de winter", "intro": "Schaatsen, markten en oliebollen", "questions": [
    mc("In welk jaar werd de laatste Elfstedentocht gereden?", "1997", ["1985", "2005", "1963"]),
    mc("Langs hoeveel steden loopt de Elfstedentocht?", "11", ["9", "12", "13"]),
    mc("Welke Limburgse plaats staat bekend om zijn kerstmarkt in de grotten?", "Valkenburg", ["Maastricht", "Roermond", "Venlo"]),
    mc("Welk lichtkunstfestival is elke winter te zien langs de Amsterdamse grachten?", "Amsterdam Light Festival", ["Glow", "Lichtjesavond", "Winterland"]),
    mc("Wat eten we in Nederland traditioneel op oudejaarsavond?", "Oliebollen", ["Kruidnoten", "Speculaas", "Poffertjes"], None, 15),
  ]},
  {"title": "Spelletjes", "intro": "Geen telefoon nodig, de quizmaster geeft de punten", "questions": [
    task("Tekenen! Eén van het duo tekent in 45 seconden een kerstboom vol cadeaus. De ander kijkt toe.", "Zelf kiezen: mooiste tekening 100 punten, tweede 50. Papier en pennen klaarleggen."),
    task("Uitbeelden! Eén van het duo beeldt een kerstfilm uit, de ander raadt.", "Geraden binnen 30 seconden: 100 punten. Niet geraden: 0. Duo's doen dit om de beurt."),
  ]},
  {"title": "Finale: dubbele punten", "intro": "Alles telt dubbel!", "multiplier": 2, "questions": [
    mc("Hoeveel rendieren trekken de slee van de Kerstman, Rudolf niet meegerekend?", "8", ["6", "9", "10"], "In het gedicht 'A Visit from St. Nicholas' zijn het er acht.", 25),
    mc("Welke Finse stad noemt zich het officiële thuis van de Kerstman?", "Rovaniemi", ["Helsinki", "Tampere", "Oulu"], None, 25),
    mc("Hoe heet de rode kerstplant in het Nederlands?", "Kerstster", ["Hulst", "Maretak", "Amaryllis"], "In het Engels heet hij poinsettia.", 25),
    mc("Onder welke plant mag je met Kerst zoenen?", "Maretak", ["Hulst", "Kerstster", "Klimop"], None, 25),
    est("Hoeveel cadeaus krijgt de 'ware liefde' in totaal in het lied 'The Twelve Days of Christmas'?", 364, "cadeaus", "Alle twaalf dagen bij elkaar opgeteld: 364."),
  ]},
 ]}

# ======================= FAMILIE 2 (12 spelers, 6 duo's) =======================
f2 = {
 "title": "Kerstquiz Familie 2", "subtitle": "1e kerstdag · 6 duo's",
 "theme": {"bg1": "#3a0f1c", "bg2": "#1f0710", "accent": "#f2c14e", "accent2": "#3aa56b"},
 "duos": [
  {"name": "Oma & Lenthe", "members": "Oma + Lenthe"},
  {"name": "Femke & Joost", "members": "Femke + Joost"},
  {"name": "Lieke & Martine", "members": "Lieke + Martine"},
  {"name": "Elin & Tim", "members": "Elin + Tim"},
  {"name": "Jasmijn & Arjen", "members": "Jasmijn + Arjen"},
  {"name": "Elles & Chantal", "members": "Elles + Chantal"},
 ],
 "rounds": [
  {"title": "Kerstmuziek", "intro": "Wie zingt het en wat is het?", "questions": [
    mc("Welke zangeres zingt 'All I Want for Christmas Is You'?", "Mariah Carey", ["Whitney Houston", "Celine Dion", "Adele"]),
    mc("Welk kerstnummer bracht Wham! in 1984 uit?", "Last Christmas", ["Jingle Bell Rock", "Merry Xmas Everybody", "Fairytale of New York"]),
    mc("Wie zingt 'Driving Home for Christmas'?", "Chris Rea", ["Chris de Burgh", "Elton John", "Phil Collins"]),
    mc("Welke band maakte in 1973 'Merry Xmas Everybody'?", "Slade", ["Queen", "Wizzard", "The Kinks"]),
    mc("Wie zingt 'White Christmas', de best verkochte kersthit aller tijden?", "Bing Crosby", ["Frank Sinatra", "Elvis Presley", "Dean Martin"]),
    mc("In welk land werd 'Stille Nacht' voor het eerst gezongen, in 1818?", "Oostenrijk", ["Duitsland", "Zwitserland", "Nederland"]),
  ]},
  {"title": "Kerst rond de wereld", "intro": "Hoe vieren ze het elders?", "questions": [
    mc("In welk land is het een traditie om met Kerst kip van KFC te eten?", "Japan", ["Zuid-Korea", "Brazilië", "Canada"]),
    mc("In Australië is het met Kerst...", "Zomer", ["Winter", "Herfst", "Lente"], None, 15),
    mc("In Finland heet de Kerstman Joulupukki. Wat betekent dat letterlijk?", "Kerstbok", ["Kerstvader", "Kerstster", "Kerstvuur"]),
    mc("Welke kerk viert Kerst op 7 januari?", "De Russisch-orthodoxe kerk", ["De katholieke kerk", "De anglicaanse kerk", "De lutherse kerk"]),
    mc("In welk land eet men met Kerst traditioneel panettone?", "Italië", ["Spanje", "Portugal", "Griekenland"]),
    mc("In Catalonië 'poept' een boomstam cadeautjes als je erop slaat. Hoe heet die?", "Caga Tió", ["Olentzero", "Belsnickel", "Krampus"], "Kinderen zingen er een liedje bij en slaan er met een stok op."),
  ]},
  {"title": "Eten en drinken", "intro": "Het kerstdiner", "questions": [
    mc("Waar zijn Brusselse spruitjes naar genoemd?", "Brussel", ["Amsterdam", "Parijs", "Utrecht"]),
    mc("Wat is de basis van glühwein?", "Rode wijn", ["Bier", "Appelsap", "Whisky"], None, 15),
    mc("Welke vogel eten Britten het vaakst met Kerst?", "Kalkoen", ["Kip", "Eend", "Gans"]),
    mc("Waar wordt marsepein vooral van gemaakt?", "Amandelen", ["Pinda's", "Hazelnoten", "Kokos"]),
    mc("Wat doen Britten vaak met hun Christmas pudding vlak voor het serveren?", "Aansteken", ["Invriezen", "Pellen", "Roken"]),
    mc("Hoe heet het Duitse kerstbrood met gedroogd fruit en poedersuiker?", "Stollen", ["Lebkuchen", "Pumpernickel", "Brezel"], "In Nederland noemen we dat kerststol."),
  ]},
  {"title": "Wie kent de familie?", "intro": "Geboortedata uit Familie 2", "questions": [
    mc("Wie is na de kerstdagen de eerstvolgende jarige?", "Jasmijn", ["Elles", "Tim", "Joost"], "Jasmijn is op 17 maart jarig."),
    mc("Hoeveel familieleden zijn er in december jarig?", "3", ["1", "2", "4"], "Martine, Femke en Arjen."),
    mc("Hoeveel familieleden zijn er in maart jarig?", "3", ["1", "2", "4"], "Jasmijn, Elles en Chantal."),
    mc("Wie zijn er in september jarig?", "Oma en Lenthe", ["Tim en Joost", "Elles en Chantal", "Martine en Arjen"]),
    mc("Hoeveel jaar is Elles jonger dan Chantal?", "9", ["7", "8", "10"], "Chantal is 40 en Elles is 31."),
    est("Hoeveel jaar zijn Martine, Tim en Arjen bij elkaar, op 25 december 2026?", 132, "jaar", "45 + 45 + 42."),
    est("Hoeveel jaar is Oma ouder dan Thirza?", 68, "jaar"),
  ]},
  {"title": "Schat het maar", "intro": "Wie zit het dichtst bij? Typ een getal.", "questions": [
    est("Hoeveel tanden heeft een volwassene, wijsheidstanden meegerekend?", 32, "tanden"),
    est("Hoeveel liter bloed heeft een volwassen mens ongeveer?", 5, "liter"),
    est("Hoeveel toetsen heeft een standaard piano?", 88, "toetsen", "52 witte en 36 zwarte."),
    est("Hoe hoog is de Euromast in Rotterdam in meters?", 185, "meter"),
    est("Hoe hoog is de Mount Everest in meters?", 8849, "meter"),
  ]},
  {"title": "Spelletjes", "intro": "Geen telefoon nodig, de quizmaster geeft de punten", "questions": [
    task("Woordenjacht! Schrijf in 45 seconden zoveel mogelijk dingen op die je in een kerstboom kunt hangen.", "Duo met de meeste unieke woorden: 100 punten, tweede 50. Papier en pennen klaarleggen."),
    task("Rijmpje! Bedenk in 60 seconden een rijmpje over Kerst en lees het voor.", "Het publiek klapt voor de mooiste: 100 punten, tweede 50."),
  ]},
  {"title": "Finale: dubbele punten", "intro": "Alles telt dubbel!", "multiplier": 2, "questions": [
    mc("Hoeveel kaarsen staan er op een menora tijdens Chanoeka?", "9", ["7", "8", "12"], "Acht kaarsen plus de dienstkaars, de shamash.", 25),
    mc("Hoe heet de Franse kersttaart 'bûche de Noël' in het Nederlands?", "Kerststronk", ["Kerstkrans", "Kerstbrood", "Kerstkoek"], None, 25),
    mc("Hoe heet 26 december in Engeland?", "Boxing Day", ["Christmas Eve", "Epiphany", "Twelfth Night"], None, 25),
    mc("Hoe heet de Kerstman in Italië?", "Babbo Natale", ["Père Noël", "Papá Noel", "Weihnachtsmann"], None, 25),
    est("Hoeveel kilometer is de gemiddelde afstand van de aarde tot de maan?", 384400, "km"),
  ]},
 ]}

for name, d in (("familie1", f1), ("familie2", f2)):
    json.dump(d, open(os.path.join(CONTENT, f"{name}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump([
  {"id": "familie1", "title": "Kerstquiz Familie 1", "subtitle": "2e kerstdag · 10 spelers, 5 duo's"},
  {"id": "familie2", "title": "Kerstquiz Familie 2", "subtitle": "1e kerstdag · 12 spelers, 6 duo's"},
], open(os.path.join(CONTENT, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(sum(len(r["questions"]) for r in f1["rounds"]), sum(len(r["questions"]) for r in f2["rounds"]))
