/* The three party games: Punchline Panic, Fib Factory and Museum of Nonsense. Loaded by the big screen only.
   All of them follow the same steps: everyone writes -> everyone picks -> the result is shown.
   Every prompt exists in English and Polish side by side, so the language can change in the middle of a round. */

/* English sentence | two spare answers | Polish sentence | two spare answers. Spare answers fill in when few people play. */
const LINES = `I opened the fridge at 3 am and found _____.|my dad, also eating|a light that judges me|Otwieram lodówkę o 3 w nocy, a tam _____.|tata, też głodny|światło i wstyd
The worst thing to shout on a plane: _____|Who wants to swap seats with the pilot?|I pressed something!|Czego nie krzyczeć w samolocie: _____|Kto się zamieni z pilotem?|Coś nacisnąłem!
My superpower is _____, but only on Tuesdays.|finding parking|smelling lies|Moja supermoc to _____, ale tylko we wtorki.|znajdowanie miejsca do parkowania|wyczuwanie ściemy
Grandma has a secret. It is _____.|a motorbike|a second, better family|Babcia ma sekret. Jest nim _____.|motocykl|drugi, lepszy wnuczek
The dog ate my _____.|tax return|other dog|Pies zjadł mi _____.|PIT|drugiego psa
A terrible name for a baby: _____|Wi-Fi|Kevin the Second|Fatalne imię dla dziecka: _____|Wifi|Paragon
A terrible name for a boat: _____|Glug Glug|Probably Fine|Fatalna nazwa dla łodzi: _____|Bul Bul|Jakoś To Będzie
I was fired because of _____.|a nap in the lift|one small fire|Wyrzucili mnie z pracy przez _____.|drzemkę w windzie|jeden malutki pożar
The worst pizza topping: _____|toothpaste|the box|Najgorszy dodatek do pizzy: _____|pasta do zębów|karton
Never go on a first date with _____.|your mum|a calculator|Na pierwszą randkę nie zabieraj _____.|mamy|kalkulatora
The doctor looked at me and said: "_____"|Wow. Can I take a photo?|Have you tried being someone else?|Lekarz spojrzał na mnie i powiedział: „_____”|O rany. Mogę zrobić zdjęcie?|Proszę usiąść. Albo lepiej nie
What does my cat do when I leave home? _____|Calls the other cats|Wears my slippers|Co robi mój kot, gdy wychodzę z domu? _____|Dzwoni po kolegów|Chodzi w moich kapciach
A bad thing to find in your soup: _____|the cook|a tiny swimmer|Niedobrze, gdy w zupie pływa _____.|kucharz|ratownik
The worst present under the Christmas tree: _____|half a sock|a bill for the tree|Najgorszy prezent pod choinką: _____|pół skarpetki|rachunek za choinkę
Santa is late because of _____.|a reindeer strike|chimney trouble (his belly)|Mikołaj się spóźnia, bo ma problem. To _____.|strajk reniferów|brzuch w kominie
My neighbour is loud because he _____.|is teaching a cow to dance|vacuums the vacuum|Sąsiad hałasuje, bo _____.|uczy krowę tańczyć|odkurza odkurzacz
The last thing I googled: _____|can you return a cat|how to look busy|Ostatnio wpisałem w Google: _____|czy kota można zwrócić|jak wyglądać na zajętego
If animals could talk, the rudest would be the _____.|goose|cat, in writing|Gdyby zwierzęta mówiły, największym chamem byłaby _____.|gęś|mewa nad morzem
A bad thing to say to a police officer: _____|Nice costume!|Race you!|Czego nie mówić policjantowi: _____|Fajne przebranie!|Kto pierwszy do ronda?
A bad thing to say to your boss: _____|Who are you again?|Shhh, I am sleeping|Czego nie mówić szefowi: _____|A pan to kto?|Cicho, śpię
The new kids' toy nobody should buy: _____|My First Chainsaw|Screaming Bear 3000|Zabawka, której nie kupuj dziecku: _____|Moja Pierwsza Piła|Miś, Który Krzyczy
A sport for lazy people: _____|sofa diving|remote control throwing|Sport dla leniwych: _____|skoki na kanapę|rzut pilotem
I would never share my _____.|chips|toothbrush, again|Nigdy z nikim nie podzielę się _____.|frytkami|szczoteczką, już nigdy więcej
What is under my bed? _____|A sock civilisation|My gym membership|Co jest pod moim łóżkiem? _____|Cywilizacja skarpetek|Karnet na siłownię
The world will end because of _____.|one wrong button|an angry pigeon|Świat się skończy przez _____.|jeden zły guzik|wkurzonego gołębia
The worst ice cream flavour: _____|onion|yesterday's fish|Najgorszy smak lodów: _____|cebulowy|wczorajsza ryba
The worst thing to do in a lift: _____|start a barbecue|sing to a stranger|Najgorsze, co można robić w windzie: _____|rozpalić grilla|śpiewać obcym
What did the snowman say to the sun? _____|Can we talk about this?|You again|Co powiedział bałwan do słońca? _____|Możemy to obgadać?|O nie, znowu ty
My phone knows too much about my _____.|midnight snacks|singing|Mój telefon wie za dużo o _____.|moich nocnych przekąskach|moim śpiewaniu
A reason to run out of a wedding: _____|the soup moved|they put my ex on the cake|Powód, żeby uciec z wesela: _____|rosół się poruszył|wujek wziął mikrofon
Uncle came to dinner with _____.|a trombone|three ducks and no explanation|Wujek przyszedł na obiad, a z nim _____.|puzon|trzy kaczki, bez wyjaśnień
A useless app: _____|Is It Monday?|Find My Nose|Bezużyteczna aplikacja: _____|Czy Dziś Poniedziałek|Znajdź Mój Nos
The worst tattoo: _____|a shopping list|"no refunds"|Najgorszy tatuaż: _____|lista zakupów|„bez zwrotów”
The robot vacuum ran away with _____.|the toaster|my left shoe|Robot sprzątający uciekł, a z nim _____.|toster|mój lewy but
How do I get out of washing up? _____|Buy new plates|Pretend to be a plant|Jak wymigać się od zmywania? _____|Kupić nowe talerze|Udawać paprotkę
Aliens landed and took only _____.|the cheese|Steve. They brought him back|Wylądowali kosmici i zabrali tylko _____.|ser|Zbyszka. Ale oddali
A strange thing to keep in your pocket: _____|warm soup|a smaller pocket|Dziwna rzecz w kieszeni: _____|ciepły rosół|mniejsza kieszeń
The gym should have a machine for _____.|lifting crisps|excuses|Na siłowni brakuje maszyny do _____.|podnoszenia chipsów|wymówek
A warning on my forehead would say: "_____"|Do not wake|May contain cheese|Ostrzeżenie na moim czole: „_____”|Nie budzić|Może zawierać ser
The teacher cried when I drew _____.|her, honestly|the same horse again|Pani w szkole płakała, gdy narysowałem _____.|ją, bardzo dokładnie|znowu tego konia
The worst place to fall asleep: _____|a wardrobe in a shop|on the judge|Najgorsze miejsce na drzemkę: _____|szafa w Ikei|ramię obcego w tramwaju
One rule in my kingdom: _____|No Mondays|Everybody hops|Jedyna zasada w moim królestwie: _____|Zakaz poniedziałków|Wszyscy skaczą
What does a fish think about all day? _____|Water. No, wait. Water|Legs|O czym cały dzień myśli ryba? _____|Woda. Zaraz. Woda|O nogach
The worst thing to say on the phone to a stranger: _____|I can see you|Are you my dad?|Najgorsze, co można powiedzieć obcemu przez telefon: _____|Widzę cię|Tato, to ty?
I would do anything for _____.|a free sample|five more minutes|Zrobię wszystko za _____.|darmową próbkę|pięć minut drzemki
Tonight's dinner: noodles with _____.|regret|more noodles|Dziś na kolację makaron i _____.|żal|drugi makaron
My autobiography will be called "_____".|Oops|I Was Told There Would Be Cake|Moja autobiografia: „_____”|Ups|Miało być ciasto
The thief broke in and only left _____.|a bad review|the house tidier|Złodziej się włamał i zostawił tylko _____.|słabą opinię|porządek`;

/* English fact | truth | three spare fakes | Polish fact | truth | three spare fakes */
const FACTS = `A group of flamingos is called a _____.|flamboyance|gossip|sunset|balancing act|Stado flamingów to po angielsku „flamboyance”, czyli dosłownie _____.|ekstrawagancja|plotka|zachód słońca|równowaga
The national animal of Scotland is the _____.|unicorn|hairy cow|hedgehog|lake monster|Zwierzę narodowe Szkocji to _____.|jednorożec|kudłata krowa|jeż|potwór z jeziora
Wombats are famous for their _____-shaped poo.|cube|star|banana|ring|Wombaty słyną z tego, że ich kupa ma kształt _____.|sześcianu|gwiazdki|banana|obwarzanka
An octopus has three _____.|hearts|stomachs|tongues|eyelids|Ośmiornica ma trzy _____.|serca|żołądki|języki|nosy
In Switzerland it is against the law to keep just one _____, because it could get lonely.|guinea pig|cow|snail|garden gnome|W Szwajcarii nie wolno trzymać tylko jednej sztuki tego zwierzęcia, bo byłoby mu smutno: _____.|świnka morska|krowa|ślimak|koza
In 1518, hundreds of people in Strasbourg could not stop _____.|dancing|laughing|whistling|counting|W 1518 roku setki mieszkańców Strasburga nie mogły przestać _____.|tańczyć|się śmiać|gwizdać|liczyć
Sea otters often sleep while holding _____.|hands|a fish|their breath|a grudge|Wydry morskie śpią często, trzymając się za _____.|łapki|ogony|uszy|brzuchy
In 1932 the Australian army fought a "war" against _____, and lost.|emus|kangaroos|sheep|beach umbrellas|W 1932 roku australijskie wojsko przegrało „wojnę”, w której wrogiem były _____.|strusie emu|kangury|owce|papugi
The man who invented the Pringles tube had some of his ashes buried in _____.|a Pringles tube|a potato field|a snack machine|his fridge|Część prochów wynalazcy tuby Pringles pochowano w _____.|tubie po Pringlesach|polu ziemniaków|automacie z przekąskami|jego lodówce
Before rubber erasers, people removed pencil marks with _____.|bread|cheese|a wet sock|cat fur|Zanim powstały gumki, ołówek ścierano za pomocą _____.|chleba|sera|mokrej skarpety|kociej sierści
In the 1830s, tomato ketchup was sold as _____.|medicine|paint|shampoo|love potion|W latach 30. XIX wieku ketchup sprzedawano jako _____.|lekarstwo|farbę|szampon|napój miłosny
Researchers in Glasgow counted over 400 Scottish words for _____.|snow|rain|hangover|sheep|Badacze z Glasgow naliczyli ponad 400 szkockich słów na _____.|śnieg|deszcz|kaca|owcę
A male gentoo penguin wins over a partner with a _____.|pebble|fish|slow dance|snowball|Samiec pingwina białobrewego zdobywa partnerkę, a jego prezentem jest _____.|kamyk|ryba|powolny taniec|śnieżka
Finland hosts the world championships in carrying your _____.|wife|neighbour|sofa|reindeer|W Finlandii odbywają się mistrzostwa świata w noszeniu _____.|żony|sąsiada|kanapy|renifera
On Venus, a day is longer than a _____.|year|marriage|century|Polish wedding|Na Wenus doba trwa dłużej niż _____.|rok|małżeństwo|stulecie|polskie wesele
The first item sold on the site that became eBay was a broken _____.|laser pointer|toaster|umbrella|guitar|Pierwszą rzeczą sprzedaną na serwisie, który stał się eBayem, był zepsuty _____.|wskaźnik laserowy|toster|parasol|budzik
The tiny pocket on jeans was made for a _____.|pocket watch|lucky coin|toothpick|bullet|Mała kieszonka w dżinsach powstała, bo trzeba było gdzieś nosić _____.|zegarek kieszonkowy|monetę na szczęście|wykałaczkę|nabój
Bubble wrap was first meant to be _____.|wallpaper|a mattress|a raincoat|a toy for babies|Folia bąbelkowa miała być początkowo _____.|tapetą|materacem|płaszczem|zabawką dla niemowląt
Play-Doh was first sold for cleaning _____.|wallpaper|teeth|horses|false beards|Ciastolina Play-Doh służyła najpierw do czyszczenia _____.|tapet|zębów|koni|sztucznych bród
The tongue of a blue whale can weigh as much as _____.|an elephant|a bus full of people|a piano|a small church|Język płetwala błękitnego może ważyć tyle, co _____.|słoń|autobus z ludźmi|fortepian|mały kościół
A koala's fingerprints look almost the same as those of a _____.|human|raccoon|frog|pianist|Odciski palców koali są prawie takie same jak odciski _____.|człowieka|szopa|żaby|pianisty
A sloth climbs down from its tree about once a week to _____.|poo|say hello|check the weather|wash|Leniwiec schodzi z drzewa mniej więcej raz w tygodniu, żeby _____.|zrobić kupę|się przywitać|sprawdzić pogodę|się umyć
If you had a big enough bath, Saturn would _____ in it.|float|dissolve|fizz|sing|Gdyby istniała tak wielka wanna, Saturn by w niej _____.|pływał|się rozpuścił|musował|śpiewał
In 1783 a hot-air balloon carried a sheep, a duck and a _____.|rooster|priest|pig|cook|W 1783 roku balonem poleciały owca, kaczka i _____.|kogut|ksiądz|świnia|kucharz
In the Second World War, a Polish army unit had a _____ named Wojtek as one of its soldiers.|bear|goat|parrot|donkey|W czasie II wojny światowej żołnierzem polskiej kompanii był Wojtek, czyli _____.|niedźwiedź|kozioł|papuga|osioł
Some cats are allergic to _____.|humans|dogs|music|Mondays|Niektóre koty mają alergię na _____.|ludzi|psy|muzykę|poniedziałki
The proper name of the # sign is _____.|octothorpe|gridlet|noughts|crossandra|Fachowa nazwa znaku # to _____.|oktotorp|kratownik|płotek mały|krzyżulec
From 1912 to 1948 you could win an Olympic medal for _____.|painting|knitting|cooking|kissing|W latach 1912–1948 medal olimpijski można było zdobyć za _____.|malarstwo|robienie na drutach|gotowanie|całowanie
Butterflies taste with their _____.|feet|wings|bottoms|eyes|Motyle czują smak _____.|nogami|skrzydłami|odwłokiem|oczami
Norway made a _____ named Nils Olav a knight.|penguin|moose|snowplough|salmon|Norwegia nadała tytuł rycerza niejakiemu Nilsowi Olavowi. To _____.|pingwin|łoś|pług śnieżny|łosoś
Deep in the Wieliczka salt mine near Kraków there is a _____ made of salt.|chapel|toilet|tram|wedding cake|Głęboko w kopalni w Wieliczce znajduje się wykuta w soli _____.|kaplica|toaleta|lokomotywa|dyskoteka
Lobsters pee out of their _____.|faces|claws|tails|knees|Homary sikają _____.|z głowy|ze szczypiec|z ogona|z kolan
People from Porto are nicknamed "_____ eaters".|tripe|cork|seagull|soap|Mieszkańcy Porto mają przydomek „zjadacze _____”.|flaków|korków|mew|mydła
The first farmed carrots were mostly _____.|purple|square|blue|poisonous|Pierwsze uprawiane marchewki były głównie _____.|fioletowe|kwadratowe|niebieskie|trujące`;

/* things to draw: English | Polish */
const SCENES = `a penguin at a job interview|pingwin na rozmowie o pracę
a cactus that wants a hug|kaktus, który chce się przytulić
a snail with a parking ticket|ślimak z mandatem za parkowanie
a ghost afraid of the dark|duch, który boi się ciemności
a potato on its first date|ziemniak na pierwszej randce
a shark at the dentist|rekin u dentysty
a snowman on the beach|bałwan na plaży
a cow that joined a rock band|krowa w zespole rockowym
a sad umbrella in the desert|smutny parasol na pustyni
a robot baking a cake|robot piecze ciasto
a giraffe in a very small car|żyrafa w bardzo małym aucie
an octopus playing the drums|ośmiornica gra na perkusji
a sandwich running away|uciekająca kanapka
a wizard who lost his keys|czarodziej, który zgubił klucze
a chicken directing traffic|kura kieruje ruchem
the moon wearing pyjamas|księżyc w piżamie
a fish afraid of water|ryba, która boi się wody
a vampire at breakfast|wampir przy śniadaniu
a dinosaur in a lift|dinozaur w windzie
a haunted toilet|nawiedzona toaleta
an elephant on a trampoline|słoń na trampolinie
two socks getting married|ślub dwóch skarpetek
a pirate on a pedalo|pirat na rowerze wodnym
a mouse with a huge moustache|mysz z ogromnymi wąsami
a banana that is late for work|banan spóźniony do pracy
a dragon with a cold|smok z katarem
a pigeon with a business plan|gołąb z biznesplanem
a jogging pizza|pizza na joggingu
a cloud that is tired of raining|chmura zmęczona deszczem
a horse in high heels|koń na szpilkach
a sheep that cannot sleep|owca, która nie może zasnąć
an alien buying bread|kosmita kupuje chleb
a crocodile knitting a scarf|krokodyl robi szalik na drutach
a teapot with road rage|wściekły czajnik za kierownicą
a very proud egg|bardzo dumne jajko
a bear stuck in a drainpipe|niedźwiedź w rynnie
a hedgehog at the hairdresser|jeż u fryzjera
a flying washing machine|latająca pralka
a spider selling hats|pająk sprzedaje kapelusze
a lazy superhero|leniwy superbohater
a king with a leaking crown|król w dziurawej koronie
a frog giving a speech|żaba wygłasza przemówienie
a volcano with hiccups|wulkan z czkawką
a dog walking its human|pies na spacerze z człowiekiem
a tree that moved to the city|drzewo, które przeprowadziło się do miasta
a mermaid on an escalator|syrena na ruchomych schodach
a reindeer on holiday|renifer na urlopie
a carrot chasing a rabbit|marchewka goni królika`;

const INK = '#24103f', PAPER = '#fffaf2', SUN = '#ffd23f';
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = s => String(s).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(a|an|the) /, '').replace(/[^a-z0-9]/g, '');
const clean = s => String(s || '').replace(/[\u0000-\u001f\s]+/g, ' ').trim().slice(0, 60);
const rows = t => t.split('\n').map(l => l.split('|'));
const pair = (en, pl) => ({ en, pl });
const num = v => Number.isFinite(+v) ? +v : 0;
let serial = 0;                                                  // makes every new question a new screen on the phones

export default function make(api) {
  const { c, text, circle, beep, send, live, players, finish, opt, tr, lang, xmas, views, view, size } = api;
  const word = x => typeof x === 'string' ? x : x[lang()];       // what a player typed stays as it is; our own texts follow the language
  const same = (a, b) => { const A = typeof a === 'string' ? [a] : [a.en, a.pl], B = typeof b === 'string' ? [b] : [b.en, b.pl]; return A.some(x => B.some(y => plain(x) === plain(y))); };

  /* ---- drawing ---- */
  const FONT = '"Baloo 2",ui-rounded,"Trebuchet MS",sans-serif', cache = new Map();
  /* text as large as fits into w × h, wrapped */
  function para(t, x, y, w, h, max, col = INK) {
    t = t.replace(' _', '\u00a0_'); const id = [t, w | 0, h | 0, max].join('|'); let r = cache.get(id);
    if (!r) for (let s = max; ; s -= 2) {
      c.font = `800 ${s}px ${FONT}`; const out = []; let l = '';
      for (let q of t.split(' ')) { while (s <= 16 && c.measureText(q).width > w) { let n = q.length; while (n > 1 && c.measureText(q.slice(0, n)).width > w) n--; if (l) out.push(l); l = ''; out.push(q.slice(0, n)); q = q.slice(n); }
        const k = l ? l + ' ' + q : q; if (l && c.measureText(k).width > w) { out.push(l); l = q; } else l = k; }
      out.push(l); if (s <= 16 || (out.length * s * 1.1 <= h && out.every(q => c.measureText(q).width <= w))) { r = { s, out }; if (cache.size > 300) cache.clear(); cache.set(id, r); break; } }
    r.out.forEach((l, i) => text(l, x, y + (i - (r.out.length - 1) / 2) * r.s * 1.1 + r.s * .05, r.s, col));
  }
  const box = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const card = (x, y, w, h, col = PAPER, edge = 0) => { box(x, y + 7, w, h, 24, '#24103f40'); if (edge) box(x - 7, y - 7, w + 14, h + 14, 30, edge); box(x, y, w, h, 24, col); };
  const tag = (t, x, y, s, col) => { c.font = `800 ${s}px ${FONT}`; const w = c.measureText(t).width + s; box(x - w / 2, y - s * .7, w, s * 1.35, s * .6, col); text(t, x, y + s * .04, s); return w; };
  /* names in one row, in their colours, made to fit */
  function tags(ps, x, y, w, s) {
    const wide = z => { c.font = `800 ${z}px ${FONT}`; return ps.reduce((a, p) => a + c.measureText(p.name).width + z * 1.25, 0); };
    let z = s; while (z > 9 && wide(z) > w) z--; let a = x - wide(z) / 2; for (const p of ps) { c.font = `800 ${z}px ${FONT}`; const k = c.measureText(p.name).width + z; tag(p.name, a + k / 2, y, z, p.color); a += k + z * .25; }
  }
  function backdrop(a, b) {
    const { W, H } = size(); c.fillStyle = xmas() ? '#14365f' : a; c.fillRect(0, 0, W, H); c.fillStyle = xmas() ? '#1b4374' : b;
    for (let i = -2; i < 12; i++) { c.beginPath(); c.moveTo(i * 220, 0); c.lineTo(i * 220 + 110, 0); c.lineTo(i * 220 - 190, H); c.lineTo(i * 220 - 300, H); c.fill(); }
  }

  /* ---- the steps every party game shares ---- */
  const base = {
    early: true,
    begin() { this.no = 0; this.t = 1; },
    ask(phase, secs) { this.phase = phase; this.t = this.T = secs; this.in = new Map; this.draft = new Map; this.notes = new Map; this.skips = new Set; this.r = ++serial; views(); },
    who() { return live(); },
    join() { }, leave() { },
    step(dt) {
      if (!live().length) return;                                  // everybody lost the connection: wait for them
      if (this.phase === 'show') { const a = this.t; this.t -= dt; if (this.tell) this.tell(a); else this.cards.forEach((k, i) => { const m = this.T - this.opens(i); if (a > m && this.t <= m) beep(k.real ? 880 : 420 + i * 40, k.real ? .4 : .15); }); if (this.t <= 0) this.after(); return; }
      const w = this.who(); this.t -= dt;
      if (Math.ceil(this.t) <= 5 && Math.ceil(this.t) < Math.ceil(this.t + dt) && this.t > 0) beep(520, .06);
      if (this.t > 0 && !w.every(p => this.in.has(p))) return;
      this.phase === 'write' ? this.written() : this.phase === 'pick' ? this.picked() : this.drawn();
    },
    /* a silly question can be swapped for another one: half of the players have to ask for it */
    enough() { return Math.max(1, Math.ceil(this.who().length / 2)); },
    msg(p, m) {
      if (m.t === 'skip' && this.phase === 'write' && this.again && this.who().includes(p) && !this.in.has(p)) {
        this.skips.add(p); const n = this.who().filter(q => this.skips.has(q)).length; if (n < this.enough()) return views();
        beep(300, .15); this.no--; this.after(); return; }
      if (!this.who().includes(p) || this.in.has(p)) return;
      if (this.phase === 'write' && m.t === 'draft') this.draft.set(p, clean(m.x));
      if (this.phase === 'write' && m.t === 'answer') {
        const x = clean(m.x); if (!plain(x) && !x) return; const no = this.refuse && this.refuse(x);
        if (no) { this.notes.set(p, no); this.draft.delete(p); return view(p); } this.in.set(p, x); beep(560 + this.in.size * 40, .1); view(p); }
      if (this.phase === 'pick' && m.t === 'vote') { const k = this.cards[num(m.i)]; if (!k || k.by.includes(p)) return; this.in.set(p, k); beep(560 + this.in.size * 40, .1); view(p); }
    },
    /* finished answers, and half-finished ones when the time ran out; equal answers become one card */
    collect() {
      const out = [];
      for (const [p, x] of [...this.draft].filter(([p]) => !this.in.has(p)).concat([...this.in])) {
        if (!x || (this.refuse && this.refuse(x))) continue; const o = out.find(k => plain(k.x) && plain(k.x) === plain(x)); o ? o.by.push(p) : out.push({ x, by: [p], votes: [] }); }
      return out;
    },
    fill(list, spare, n) { for (const x of spare) { if (list.length >= n) break; if (!list.some(k => same(k.x, x))) list.push({ x, by: [], votes: [], house: true }); } return list; },
    count() { for (const [p, k] of this.in) k.votes.push(p); },
    give(p, n) { p.score += n; this.got.set(p, (this.got.get(p) || 0) + n); },
    show(order) { this.cards = order; this.phase = 'show'; this.t = this.T = this.opens(order.length - 1) + 5; this.r = ++serial; views(); },
    opens(i) { return .8 + i * Math.min(1.4, 9 / this.cards.length); },
    last() { return this.no === this.total; },
    head() { return this.last() ? tr('Last round: double points!') : tr('Round {0} of {1}', this.no, this.total); },
    over() { const r = [...players.values()].sort((a, b) => b.score - a.score); finish(() => [r.length > 1 && r[0].score === r[1].score ? tr('It is a draw!') : tr('{0} wins!', r[0].name), tr('Points'), r.map(p => ({ name: p.name, color: p.color, v: p.score }))]); },
    view(p) {
      const hold = (a, b) => ({ v: 'wait', chat: 1, text: tr(a), sub: b ? tr(b) : '' });
      if (this.phase === 'show') { const n = this.got.get(p); return { v: 'wait', chat: 1, text: n ? tr('+{0} points!', n) : tr('Look at the big screen'), sub: tr('Your points: {0}', p.score) }; }
      if (!this.who().includes(p)) return this.rest(p, hold);
      if (this.in.has(p)) return hold('Got it!', 'Waiting for the others.');
      if (this.phase === 'write') return { v: 'write', r: this.r, head: this.head(), q: this.question(), sub: tr(this.hint), note: tr(this.notes.get(p) || ''), skip: this.again ? [this.who().filter(q => this.skips.has(q)).length, this.enough(), this.skips.has(p) ? 1 : 0] : null };
      if (this.phase === 'pick') return { v: 'choose', r: this.r, head: tr(this.choose), q: this.question(), list: this.cards.map((k, i) => [i, this.label(k), k.by.includes(p) ? 1 : 0]) };
      return hold('Look at the big screen');
    },
    rest(p, hold) { return hold('Look at the big screen'); },
    label(k) { return word(k.x).toLowerCase().replace(/[.!]+$/, ''); },   // capital letters would give the real answer away

    /* top line: round and time; bottom line: everyone with their points, a tick when they are done */
    frame() {
      const { W, H } = size(); document.getElementById('mini').style.visibility = this.phase === 'pick' || this.phase === 'show' ? 'hidden' : ''; /* the small QR code would cover the cards */ text(this.head(), 40, 54, 42, xmas() ? '#fff' : INK, 'left');
      if (this.phase !== 'show') { const s = Math.max(0, Math.ceil(this.t)), x = W / 2; circle(x, 56, 44, INK); c.strokeStyle = s <= 10 ? '#ff5b3d' : SUN; c.lineWidth = 9; c.lineCap = 'butt'; c.beginPath(); c.arc(x, 56, 38, -1.571, -1.571 + 6.283 * Math.max(0, this.t / this.T)); c.stroke(); text(String(s), x, 59, 36, '#fff'); }
      const ps = live().sort((a, b) => b.score - a.score), two = ps.length > 10, per = two ? Math.ceil(ps.length / 2) : ps.length, w = Math.min(260, (W - 220) / Math.max(1, per)), h = two ? 40 : 56;
      const need = this.phase === 'show' ? [] : this.who();
      ps.forEach((p, i) => { const x = 40 + (i % per) * w, y = H - (two ? 96 : 76) + (i / per | 0) * 46; box(x, y, w - 10, h, h / 2, p.color); const done = this.phase !== 'show' && this.in.has(p), wait = need.includes(p) && !done;
        c.globalAlpha = wait ? .55 : 1; c.font = `800 ${h * .5}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText((done ? '✓ ' : '') + p.name, x + 16, y + h / 2 + 2, w - 80); text(String(p.score), x + w - 26, y + h / 2 + 2, h * .55, INK, 'right'); c.globalAlpha = 1; });
    },
    /* the answer cards inside a rectangle; open = also show who wrote and who picked */
    grid(x, y, w, h, cols, colour) {
      const n = this.cards.length, R = Math.ceil(n / cols), gap = 22, cw = (w - gap * (cols - 1)) / cols, ch = Math.min(210, (h - gap * (R - 1)) / R), show = this.phase === 'show', top = y + (h - R * ch - gap * (R - 1)) / 2;
      this.cards.forEach((k, i) => {
        const r = i / cols | 0, inRow = r === R - 1 ? n - r * cols : cols, a = x + (w - inRow * cw - (inRow - 1) * gap) / 2 + (i % cols) * (cw + gap), b = top + r * (ch + gap), open = show && this.T - this.t > this.opens(i), f = Math.min(1, ch / 170);
        card(a, b, cw, ch, open && k.real ? '#9be564' : open && k.best ? SUN : PAPER, open && (k.real || k.best) ? '#fff' : 0);
        para(this.label(k), a + cw / 2, b + (show ? ch * .42 : ch / 2), cw - 40, ch * (show ? .46 : .8), 46);
        if (!open) return;
        const who = k.real ? tr('The truth!') : k.house ? tr('Made up by the computer') : ''; if (who) tag(who, a + cw / 2, b + 2, 26 * f, colour); else tags(k.by, a + cw / 2, b + 2, cw - 30, 28 * f);
        if (k.votes.length) { tags(k.votes, a + cw / 2, b + ch - 28 * f, cw - 30, 26 * f); }
      });
    }
  };
  const double = g => g.last() ? 2 : 1;

  /* =====================================================================
     PUNCHLINE PANIC: finish the sentence, vote for the funniest answer
     ===================================================================== */
  const laugh = {
    ...base, again: true, hint: 'Make it funny. Votes are secret until the end of the round.', choose: 'Which one is the funniest?',
    start() { this.begin(); this.total = opt('laugh', 'rounds'); this.bag = shuffle(rows(LINES)); this.after(); },
    after() { if (this.no >= this.total) return this.over(); this.no++; if (!this.bag.length) this.bag = shuffle(rows(LINES)); const [q, a, b, Q, A, B] = this.bag.pop(); this.q = pair(q, Q); this.spare = shuffle([pair(a, A), pair(b, B)]); this.ask('write', 75); },
    question() { return word(this.q); },
    label(k) { return word(k.x); },
    written() { this.cards = shuffle(this.fill(this.collect(), this.spare, 3)); this.ask('pick', 40); },
    /* the result in two steps: first who wrote each answer, then, from the fewest to the most, who voted for it. Points come last,
       so neither the score line nor the phones give anything away. The cards stay where they were during the vote. */
    picked() {
      this.count(); this.got = new Map; this.paid = false; const top = Math.max(1, ...this.cards.map(k => k.votes.length)), n = this.cards.length, gap = Math.min(1.1, 7 / n);
      for (const k of this.cards) k.best = k.votes.length === top;
      this.cards.forEach((k, i) => k.name = 1 + i * gap); this.turn = 1 + n * gap + 1.6;
      [...this.cards].sort((a, b) => a.votes.length - b.votes.length).forEach((k, i) => k.vote = this.turn + .8 + i * gap); this.end = this.turn + .8 + n * gap;
      this.phase = 'show'; this.t = this.T = this.end + 5; this.r = ++serial; views();
    },
    tell(was) {
      const a = this.T - was, b = this.T - this.t; for (const k of this.cards) { if (a < k.name && b >= k.name) beep(480, .15); if (a < k.vote && b >= k.vote) beep(k.best ? 880 : 620, k.best ? .4 : .15); }
      if (this.paid || (b < this.end && this.t > 0)) return; this.paid = true; const d = double(this);
      for (const k of this.cards) for (const p of k.by) this.give(p, d * (k.votes.length + (k.best ? 1 : 0))); views();
    },
    view(p) { return this.phase === 'show' && !this.paid ? { v: 'wait', chat: 1, text: tr('Look at the big screen') } : base.view.call(this, p); },
    results(x, y, w, h, cols) {
      const n = this.cards.length, R = Math.ceil(n / cols), gap = 22, cw = (w - gap * (cols - 1)) / cols, ch = Math.min(230, (h - gap * (R - 1)) / R), top = y + (h - R * ch - gap * (R - 1)) / 2, now = this.T - this.t, bar = ch * .27;
      this.cards.forEach((k, i) => {
        const r = i / cols | 0, inRow = r === R - 1 ? n - r * cols : cols, a = x + (w - inRow * cw - (inRow - 1) * gap) / 2 + (i % cols) * (cw + gap), b = top + r * (ch + gap), named = now >= k.name, voted = now >= k.vote, win = k.best && now >= this.end;
        card(a, b, cw, ch, PAPER, win ? SUN : 0);
        /* top band: the author, in the author's colour; bottom band: the votes */
        c.save(); c.beginPath(); c.roundRect(a, b, cw, ch, 24); c.clip(); c.fillStyle = named ? k.by.length ? k.by[0].color : '#cfc6dd' : '#e9e2d6'; c.fillRect(a, b, cw, bar); if (voted) { c.fillStyle = win ? '#fff' : '#efe6d6'; c.fillRect(a, b + ch - bar, cw, bar); } c.restore();
        para(named ? k.by.length ? k.by.map(p => p.name).join(' + ') : tr('Made up by the computer') : '?', a + cw / 2, b + bar / 2, cw - 40, bar * .9, bar * .66);
        para(this.label(k), a + cw / 2, b + ch / 2, cw - 40, ch - bar * 2 - 8, 44);
        if (!voted) return; const lab = tr('Votes: {0}', k.votes.length), s = bar * .5; text(lab, a + 24, b + ch - bar / 2 + 2, s, INK, 'left');
        c.font = `800 ${s}px ${FONT}`; const l = c.measureText(lab).width + 44; if (k.votes.length) tags(k.votes, a + l + (cw - l - 16) / 2, b + ch - bar / 2, cw - l - 16, s);
      });
    },
    draw() {
      const { W, H } = size(); backdrop('#ff7a5c', '#ff8a6e');
      /* speech bubble */
      card(80, 120, W - 160, 190, INK); c.fillStyle = INK; c.beginPath(); c.moveTo(180, 300); c.lineTo(260, 300); c.lineTo(170, 356); c.fill(); para(this.question(), W / 2, 215, W - 260, 160, 62, '#fff');
      if (this.phase === 'write') { para(tr('Write your answer on your phone'), W / 2, H * .56, W * .7, 160, 60, xmas() ? '#fff' : INK); text(tr('{0} of {1} done', this.in.size, this.who().length), W / 2, H * .7, 40, xmas() ? '#fff' : INK); }
      else { const n = this.cards.length, cols = n <= 4 ? 2 : n <= 9 ? 3 : 4; if (this.phase === 'pick') this.grid(60, 376, W - 120, H - 490, cols, '#cfc6dd');
        else { this.results(60, 386, W - 120, H - 490, cols); tag(tr(this.T - this.t < this.turn ? 'Who wrote it?' : 'Who got the votes?'), W / 2, 318, 40, SUN); } }
      this.frame();
    }
  };

  /* =====================================================================
     FIB FACTORY: invent a fake answer, find the real one
     ===================================================================== */
  const bluff = {
    ...base,
    refuse(x) { const a = plain(x), t = [this.truth.en, this.truth.pl].map(plain); return t.some(q => a === q || (q.length > 3 && a.includes(q))) ? 'That is too close to the real answer! Invent something else.' : ''; },
    score(artist) {
      this.count(); this.got = new Map; const d = artist ? 1 : double(this);
      for (const k of this.cards) { if (k.real) for (const p of k.votes) { this.give(p, 3 * d); if (artist) this.give(artist, 2); } else for (const p of k.by) if (k.votes.length) this.give(p, 2 * d * k.votes.length); }
      /* fakes that nobody believed come first, the truth last */
      this.show([...this.cards].sort((a, b) => !!a.real - !!b.real || a.votes.length - b.votes.length));
    },
    mix(spare, n) { this.cards = [...this.collect(), { x: this.truth, by: [], votes: [], real: true }]; shuffle(this.fill(this.cards, spare, n)); this.ask('pick', 40); }
  };
  const fibs = {
    ...bluff, again: true, hint: 'Fill the gap with a lie that others will believe.', choose: 'Which one is true?',
    start() { this.begin(); this.total = opt('fibs', 'rounds'); this.bag = shuffle(rows(FACTS)); this.after(); },
    after() { if (this.no >= this.total) return this.over(); this.no++; if (!this.bag.length) this.bag = shuffle(rows(FACTS)); const [q, t, a, b, d, Q, T, A, B, D] = this.bag.pop(); this.q = pair(q, Q); this.truth = pair(t, T); this.spare = shuffle([pair(a, A), pair(b, B), pair(d, D)]); this.ask('write', 75); },
    question() { return word(this.q); },
    written() { this.mix(this.spare, 4); },
    picked() { this.score(); },
    draw() {
      const { W, H } = size(); backdrop('#14b8a6', '#27c2b1');
      /* a factory ticket with punched corners */
      card(80, 120, W - 160, 190, PAPER); for (const x of [80, W - 80]) circle(x, 215, 26, xmas() ? '#14365f' : '#14b8a6'); para(this.question(), W / 2, 215, W - 280, 160, 58);
      if (this.phase === 'write') { para(tr('Write a believable lie on your phone'), W / 2, H * .56, W * .7, 160, 60, xmas() ? '#fff' : INK); text(tr('{0} of {1} done', this.in.size, this.who().length), W / 2, H * .7, 40, xmas() ? '#fff' : INK); }
      else { const n = this.cards.length; this.grid(60, 350, W - 120, H - 464, n <= 4 ? 2 : n <= 9 ? 3 : 4, '#cfc6dd'); }
      this.frame();
    }
  };

  /* =====================================================================
     MUSEUM OF NONSENSE: everyone draws, the others invent titles, then look for the real one
     ===================================================================== */
  const museum = {
    ...bluff, hint: 'Invent a title for this drawing that others will believe.', choose: 'What is the real title?',
    start() { this.begin(); this.total = 0; this.bag = shuffle(rows(SCENES)).map(([a, b]) => pair(a, b)); this.art = new Map; for (const p of live()) this.job(p); this.ask('draw', opt('museum', 'time')); },
    job(p) { this.art.set(p, { p, w: this.bag.pop(), lines: [], n: 0 }); },
    join(p) { if (this.phase === 'draw' && !this.art.has(p) && this.bag.length > 8) this.job(p); },
    who() { return this.phase === 'draw' ? live().filter(p => this.art.has(p)) : live().filter(p => p !== this.now.p); },
    head() { return this.phase === 'draw' ? tr('Drawing time') : tr('Exhibit {0} of {1}', this.no, this.total); },
    question() { return tr('Drawing by {0}', this.now.p.name); },
    msg(p, m) {
      if (this.phase !== 'draw') return base.msg.call(this, p, m);
      const a = this.art.get(p); if (!a || this.in.has(p)) return;
      if (m.t === 'clear') { a.lines = []; a.n = 0; } if (m.t === 'skip') { this.bag.unshift(a.w); a.w = this.bag.pop(); a.lines = []; a.n = 0; return view(p); } if (m.t === 'done') { if (!a.lines.length) return; this.in.set(p, 1); beep(700, .1); view(p); }
      if (m.t === 'd' && Array.isArray(m.p) && a.n < 24000) { if (m.s || !a.lines.length) a.lines.push({ c: /^#[0-9a-f]{6}$/.test(m.k) ? m.k : INK, p: [] }); const l = a.lines[a.lines.length - 1]; for (const v of m.p.slice(0, 400)) l.p.push(Math.max(0, Math.min(1, num(v)))); a.n += m.p.length; }
    },
    view(p) { if (this.phase === 'draw' && this.art.has(p) && !this.in.has(p)) return { v: 'draw', r: this.r, word: word(this.art.get(p).w), done: 1, skip: 1 }; return base.view.call(this, p); },
    rest(p, hold) { return p === this.now?.p ? hold('This is your drawing!', 'Keep a straight face. You get 2 points for everyone who finds the real title.') : hold('Look at the big screen'); },
    drawn() { this.list = shuffle([...this.art.values()].filter(a => a.lines.length && players.has(a.p.id))).slice(0, 8); this.total = this.list.length; this.after(); },
    after() {
      if (this.no >= this.total) return this.total ? this.over() : finish(() => [tr('Nobody drew anything'), '', []]);
      this.now = this.list[this.no++]; this.truth = this.now.w; if (live().every(p => p === this.now.p)) return this.after(); this.ask('write', 60);
    },
    written() { this.mix(shuffle([...this.bag]).slice(0, 6), 4); },
    picked() { this.score(this.now.p); },
    draw() {
      const { W, H } = size(); backdrop('#9482e6', '#a091ea'); const ink = xmas() ? '#fff' : INK;
      if (this.phase === 'draw') { para(tr('Draw what your phone tells you. Nobody else may see it!'), W / 2, H * .3, W * .75, 200, 70, ink);
        /* empty frames that get a tick */
        const ps = this.who(), n = ps.length, w = Math.min(190, (W - 120) / n - 16); ps.forEach((p, i) => { const x = W / 2 + (i - (n - 1) / 2) * (w + 16), ok = this.in.has(p); card(x - w / 2, H * .48, w, w * .75, '#c98a2b'); box(x - w / 2 + w * .07, H * .48 + w * .07, w * .86, w * .61, 6, ok ? SUN : '#fff'); text(ok ? '✓' : '?', x, H * .48 + w * .39, w * .4); tag(p.name, x, H * .48 + w * .92, Math.min(28, w * .16), p.color); }); return this.frame(); }
      const h = H - 250, w = h * 4 / 3, x = 60, y = 130; card(x - 20, y - 20, w + 40, h + 40, '#c98a2b'); box(x - 8, y - 8, w + 16, h + 16, 8, '#8a5a14'); box(x, y, w, h, 4, '#fff');
      c.lineJoin = c.lineCap = 'round'; c.lineWidth = w * .011; for (const l of this.now.lines) { c.strokeStyle = l.c; c.beginPath(); for (let i = 0; i < l.p.length; i += 2) { const a = x + l.p[i] * w, b = y + l.p[i + 1] * h; i ? c.lineTo(a, b) : (c.moveTo(a, b), c.lineTo(a + .1, b)); } c.stroke(); }
      const X = x + w + 55, ww = W - X - 40; tag(this.question(), X + ww / 2, 140, 34, this.now.p.color);
      if (this.phase === 'write') { para(tr('Invent a title on your phone'), X + ww / 2, H * .42, ww, 260, 58, ink); text(tr('{0} of {1} done', this.in.size, this.who().length), X + ww / 2, H * .64, 38, ink); }
      else this.grid(X, 190, ww, H - 300, this.cards.length <= 6 ? 1 : 2, '#cfc6dd');
      this.frame();
    }
  };
  return { laugh, fibs, museum };
}
