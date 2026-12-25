/* Ezu, the website helper.
   It answers only from what this website says: the visible products and common questions in data.js.
   Change those and the answers change too. When the website has no answer, it says so and offers the team. */
(function () {
  const D = window.EZD;
  const products = D.products.filter(p => !p.hidden);
  const byId = id => products.find(p => p.id === id);
  const inInd = id => products.filter(p => p.industry === id);
  const ind = (id) => D.industries.find((i) => i.id === id);

  /* ---------- what people call each product: [pattern, points] ---------- */
  const names = {
    "admission-enquiry": [[/admissions?|course (detail|enquir|timing)|enrol|class timings?/, 7]],
    "trial-class": [[/trial (class|lesson|session)|demo (class|lesson)|sample class/, 8]],
    "fee-reminder": [[/fee reminders?|fees? (are )?(due|late|overdue)|tuition fees?|collect fees?|school fees?/, 7]],
    "chair-booking": [[/chair booking|salon (appointment|booking|slot)|haircut|salon.*cancel|barber.*slot/, 8]],
    "membership-renewal": [[/membership|gym pass|renew.*gym/, 7]],
    "come-back-offer": [[/come ?back offer|salon (offer|visit)|bring back (a )?(salon|gym)|salon.*(return|offer|back)/, 8]],
    "site-visit-booking": [[/site visits?|property (visits?|viewings?|tours?)|book .*viewing|visit a flat|schedule a viewing|tour a flat/, 7]],
    "treatment-follow-up": [[/treatment (plan|follow|visit|reminder)|next treatment|course of visits|visit (two|2) of|treatment.*booking/, 8]],
    "bring-back-regulars": [[/regulars?|repeat (guests?|diners?)|stamp card|returning diners?|bring .* (guests?|diners?) back/, 7]],
    "whatsapp-sales": [[/whatsapp/, 2], [/sales agent/, 3], [/chat ?bot/, 2], [/\b(night|late)\b/, 1], [/\b(reply|replies|answer)\b/, 1], [/\bmessages?\b/, 1]],
    "outfit-builder": [
      [/\boutfits?\b|complete (the|my) look|what (goes|pairs) with|style (my|a|this) (hoodie|look|shirt)/, 6],
      [/match(ing)? (clothes|pants|sweatpants|tops|shoes|sneakers|pieces)|cross[ -]?sell|full (fit|look)|buy one (thing|item) and leave/, 5]
    ],
    "drop-alerts": [
      [/\bdrop (alerts?|notifications?|reminders?|goes live)|\b(product|stock|clothing|hoodie|next|new) drops?\b|new (stock|arrivals)|product launch/, 6],
      [/\brestock|back in stock|stock (alerts?|notifications?)|(notify|alert) .* (in stock|stock arrives|drops?|launch)/, 5]
    ],
    "size-finder": [
      [/\b(sizing|size (finder|guide|chart|help|suggestion|recommendation))\b|(which|what|right|my usual) size|ask about size/, 6],
      [/\b(loose|relaxed|oversized|regular) fit|\b(pick|choose|find|know) (my |your |a |the )?size|will (it|this) fit/, 5]
    ],
    "product-photo": [[/photo|picture|\bimages?\b/, 2], [/studio|shoot/, 2]],
    "cart-recovery": [[/\bcarts?\b/, 3], [/abandon/, 3], [/without paying|check ?out/, 2]],
    "sales-analytics": [[/analytic/, 3], [/\breports?\b|dashboard|\bprofit/, 2], [/sales (went|go|are|is|drop|down|up|fall|fell|low|data|number)/, 3], [/\bsales\b/, 1]],
    "buyer-offers": [[/bargain|negotiat|haggl/, 3], [/buyer offer|price offers?|lowest price/, 3]],
    "instagram-dm": [[/\b(instagram|insta|ig) (dms?|direct messages?|comments?|seller|orders?)\b|\bdm seller\b|price in dm|social selling|comment.*price|price.*comment/, 8]],
    "social-media": [[/social media/, 3], [/instagram|facebook/, 2], [/\bposts?\b|\bposting\b|caption/, 2]],
    "seo-audit": [[/\bseo\b/, 3], [/google/, 2], [/\brank/, 2], [/website.*(show|find|found|visib)/, 2]],
    "lead-generation": [[/\bleads?\b/, 2], [/(find|get|need|want|more|new) (\w+ )?(buyers|customers|clients|people to sell)/, 3], [/generat/, 1]],
    "order-management": [[/order management/, 4], [/(manage|track|organi[sz]e|mix\w*) (\w+ )?orders|orders? .*mixed/, 3], [/\borders\b/, 1]],
    "marketplace-listing": [[/\blistings?\b/, 3], [/marketplace/, 3], [/amazon|flipkart|meesho/, 2]],
    "price-monitoring": [[/supplier|vendor/, 3], [/price (monitor|track|alert|chang)/, 3]],
    "order-taking": [[/order.?taking/, 4], [/food orders?|kitchen/, 3], [/(take|taking|miss|missed) (\w+ )?orders/, 2], [/\bmenu\b/, 2]],
    "restaurant-support": [[/(customer )?support agent|customer support/, 3], [/same questions/, 3], [/book(ing)? (a )?table|\bguests?\b/, 2]],
    "appointments": [
      [/appointment/, 3], [/\bslots?\b/, 2], [/\bbookings?\b/, 1],
      [/\bcheck[ -]?ups?\b|\brecalls?\b|\b(return(ing)?|next|repeat|follow[ -]?up) visits?\b/, 7],
      [/\breturning patients?\b|patients?.*(come back|follow[ -]?up|remind)|(?:remind|follow[ -]?up).*patients?\b/, 7]
    ],
    "patient-enquiry": [[/patients?\b/, 2], [/enquir|inquir/, 2]],
    "lead-qualification": [[/qualif/, 4], [/serious buyers?/, 3], [/property leads?/, 3]],
    "follow-up": [[/follow.?ups?|following up/, 4]],
    "cod-check": [[/\bcod\b|cash (on delivery|orders?)/, 4], [/parcels?.*(back|return)|\brto\b/, 3]],
    "returns": [[/\breturns\b|exchang/, 4], [/wrong size|too (tight|small|big|loose)/, 3]],
    "review-request": [[/(google|more|get|ask\w*|collect) (\w+ )*reviews?\b|review request/, 4]],
    "table-booking": [[/table (booking|reserv)|book(ing)? (a )?table/, 4], [/reservations?/, 3]],
    "missed-call": [[/\b(miss(ed|ing)?|unanswered)[ -](\w+ )?calls?\b/, 5], [/(phone|calls?) .*(busy|ring|nobody|no one)/, 3]],
    "catering-quote": [[/cater/, 5], [/party (order|food)|bulk (order|food)/, 4]],
    "waiting-list": [[/wait(ing)? ?list/, 5], [/cancel\w* (slot|appointment|booking)|empty slots?/, 4]],
    "flat-shortlist": [[/shortlist/, 5], [/(over|out of) budget/, 3], [/\bflats?\b/, 2]],
    "rent-reminder": [[/\brent\b|tenants?/, 4]]
  };
  const trades = {
    coaching: /tuition|coaching|classes|education|tutor|academy|admissions?/,
    salons: /\bsalons?\b|barber|haircut|\bgyms?\b|fitness studio/,
    restaurant: /restaurant|\bcafe\b|\bfood\b|\bdhaba\b|\bbakery\b|cloud kitchen/,
    clinic: /clinic|doctor|hospital|dentist|dental|\bpatients?\b/,
    realestate: /real ?estate|property|properties|\bbroker/,
    ecommerce: /e[ -]?commerce|online (shop|store|brand|business)|cloth|boutique|fashion|\bkurta|hoodie|streetwear|sneaker|jewel/
  };
  const later = /school|college|factory|manufactur|agency owner|professional services/;
  const otherTrades = /\bhotel|travel|transport|farm|garage|lawyer|accountant|\bpharmacy|laundry|photographer/;

  // Things that are clearly not about this store
  const offTopic = /weather|\bnews\b|cricket|football|\bipl\b|movie|\bsongs?\b|\bpoem|\bessay|\bjokes?\b|\bstory\b|recipe|politic|president|prime minister|election|capital of|homework|\bmaths?\b|translate|horoscope|bitcoin|crypto|stock market|\bcode\b|python|javascript|\bfever\b|medicine|what is love|girlfriend|boyfriend|chatgpt|\bcelebrity|who (won|invented|discovered)|\d ?[-+*x/] ?\d/;
  // About a store like this one, but the website does not say
  const notSaid = /refund|cancel|guarantee|warranty|privacy|\bdata\b.*(safe|secure|share|store)|(safe|secure).*\bdata\b|\boffice\b|address|located|location|\bgst\b|invoice|discount|coupon|\btrial\b|\bfree\b|language|hindi|\bapi\b|shopify|woocommerce|integrat|\btally\b|zoho|\bjobs?\b|\bhiring\b|career|review|testimonial|clients have|how many (clients|customers)|franchise|\bowner\b|founder/;

  const topics = [
    ["self", /(your|ur) name|who is ezu|\bezu\b$|are you (a |an )?(\w+ )?(bot|robot|ai|human|real|person|machine)\b|who are you|what are you/],
    ["human", /contact|phone number|whatsapp number|your number|call (you|me)|e-?mail|(talk|speak|chat) (to|with) (a |the |your |some)?(human|person|team|someone|agent|real)|reach you/],
    ["choose", /which (one|product|agent|ai|is best|should)|recommend|suggest|help me (choose|pick|decide)|what (should|do) i (buy|need|pick|get)|best (for|one)|not sure|confus/],
    ["difference", /difference|what(s| is| are) (an? )?(ai )?(agents?|automations?)\b|agents? (or|vs|and) automations?/],
    ["compare", /software agency|\bagency\b|freelancer|compare|why (you|choose|should i|ezy)|better than|instead of/],
    ["extra", /hosting|running cost|monthly|maintenance|after delivery|after sales|extra cost|hidden|support (cost|fee|charge)|ongoing/],
    ["pay", /\bpay(ing|ment|ments)?\b|advance|\bhalf\b|50 ?%|instal?ment|\bupi\b/],
    ["price", /pric|\bcosts?\b|how much|\bfees?\b|charge|\brates?\b|expensive|cheap|budget|quot(e|ation)/],
    ["time", /how (long|soon|fast|many days)|deliver|\bdays\b|immediate|instant|when (will|can|do)|\bready in|time (does|will|to)|download/],
    ["who", /who (builds?|makes?|made|built|develop|creates?)|zariva/],
    ["multiple", /more than one|(two|three|several|many|multiple|both) (products?|agents?|of)|together|combine|bundle/],
    ["custom", /\bcustom(ise|ize|ised|ized|isation|ization)?\b|\bmodif|personal|special (change|need|require)|changed? to suit|suit my|fit my|\btailor/],
    ["control", /without asking|\bcontrol\b|mistake|go(es)? wrong|\bwrong (answer|reply)|\brules\b|trust|on its own|by itself/],
    ["skill", /need to know|technical|computer|coding|\beasy\b|difficult|\bhard\b|train|teach|learn|beginner/],
    ["order", /(how|where) (do|can|to|does|should) (\w+ )?(order|buy|start|begin|purchase|get started|it work|this work|get one)|how (it|this) works|place an? order|\bprocess\b|\bsteps?\b|want to (order|buy)( (one|it|this|now|something|a product|an? (ai )?(agent|automation)))?$|get started|\bmy (order|cart)\b/],
    ["sample", /sample|demos? (real|true|live)|real (data|customers?|results?)|\bfake\b/],
    ["demo", /\bdemos?\b|\bwatch\b|show me|see it/],
    ["industries", /industr|which business|what (kind|type)s? of (business|shop)|sectors?/],
    ["products", /products?\b|what (do|can|does) (you|ezy\w*|it) (sell|do|offer|have|make)|\bsell\b|services?|catalog|\bshelf\b|everything|agents\b|automations\b|\btools\b/],
    ["about", /ezy ?dhandha|what is this|this (website|site|page)|about (you|us|your|the company)|\bcompany\b/]
  ];

  /* ---------- small typing mistakes ---------- */
  const vocab = "whatsapp price prices pricing cost order orders product products photo photos photography picture demo delivery deliver payment support restaurant clinic estate ecommerce customer customers customise automation automations agent agents appointment appointments checkup checkups reminders marketplace listing supplier analytics instagram social media website google leads training monthly hosting difference industry industries business contact number email refund refunds discount follow patient patients recovery video videos sales account weather cricket questions message messages without works people agency choose recommend management generate buyers together bargain bargaining".split(" ");
  const known = new Set(vocab);
  const near = (a, b) => { // same word with one letter wrong, missing, extra or swapped
    if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  };
  const plain = /^(about|there|their|these|those|where|which|would|could|should|other|every|after|never|orders?|start|short|store|works?|words?|works|phone|photo|right|great|price|prize|leads|least|shops?|please)$/;
  const tidy = (q) => q.toLowerCase().replace(/[’']/g, "").replace(/[‐‑–—-]/g, " ").replace(/&/g, " and ").replace(/[^a-z0-9%+*/.\- ]/g, " ").replace(/\.(\s|$)/g, " ").replace(/\s+/g, " ").trim()
    .split(" ").map((w) => w.length < 5 || known.has(w) || plain.test(w) ? w : vocab.find((v) => v.length > 4 && near(w, v)) || w).join(" ");

  const index = products.map(p => ({ p, name: tidy(p.name), problem: tidy(p.problem) }));

  /* ---------- how Ezu talks ---------- */
  const used = {};
  const say = (k, list) => { let i; do i = Math.floor(Math.random() * list.length); while (list.length > 1 && i === used[k]); used[k] = i; return list[i]; };
  const feel = () => say("feel", ["That is a tiring one, and we can take it off your hands.", "That sounds tiring. Let me help.", "Good news, there is a helper for exactly that.", "You should not have to do that by hand."]);
  const daytime = () => { const n = new Date().getHours(); return n < 5 ? "Hello" : n < 12 ? "Good morning" : n < 17 ? "Good afternoon" : "Good evening"; };

  /* ---------- answers ---------- */
  const faq = (start) => {
    const f = D.faq().find(([q]) => q.startsWith(start));
    return f ? f[1] : "";
  };
  const soon = () => "It is not an instant download. " + faq("Do I get it").replace(/^No\. /, "");
  const opens = (i) => `${i.name} ${i.id === "realestate" ? "opens" : "open"} next.`;
  const demo = (p) => ({ label: "Watch the demo", go: p.id });
  const add = (p) => ({ label: "Add to order", add: p.id });
  const see = (label, href) => ({ label, href });
  const team = (q) => ({ label: "Ask the team", ask: q });
  const status = (p) => ind(p.industry).open ? "" : `${opens(ind(p.industry))} You can watch the demo now and ask the team about it.`;
  const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const does = (p) => /^Ask\b/.test(p.line) ? `With <b>${p.name}</b> you can ${low(p.line)}` : `<b>${p.name}</b> ${low(p.line)}`;
  const card = (p, story) => ({
    text: [
      story ? feel() : "",
      does(p),
      p.id === "appointments"
        ? "For example, when a returning patient’s checkup is due, it can send a reminder with their permission and offer free slots."
        : `You get ${low(p.get)}.`,
      status(p) || say("ask", ["Want to see it working?", "Shall I show you the demo?", "The demo is short. Want a look?"])
    ],
    acts: [demo(p), add(p)],
    chips: ["What does it cost?", "What do you need from me?", "What changes for me?"],
    product: p
  });
  const shelf = (id) => inInd(id).map((p) => ({ label: p.name, say: p.name }));

  const replies = {
    human: () => ({ text: ["Open your order and put your question in Business details. Choose <b>Send on WhatsApp</b> to share it with the team."], acts: [team("")] }),
    choose: () => ({ text: ["Let us find out together. What takes up most of your time right now? For example:"], chips: ["Customers message at night and nobody replies", "I need more people to sell to", "Orders get mixed up", "I run a restaurant"] }),
    difference: () => ({ text: ["An <b>AI agent</b> talks and decides. It reads a message, checks your rules, then replies or takes action.", "An <b>automation</b> repeats a task. When one thing happens, the next step runs by itself."], chips: ["What do you sell?", "Which one fits my shop?"] }),
    compare: () => ({ text: ["With a usual software agency you start with a sales talk and explain everything. Here you pick a ready product from the shelf, watch its demo first, and our team fits it to your business."], acts: [see("See the comparison", "#compare")] }),
    extra: () => ({ text: ["Besides the one-time product cost, you may pay for:", "• <b>Special changes</b>, only if you need more than the standard product<br>• <b>Monthly support</b>, for upkeep and technical help after delivery<br>• <b>Hosting and AI usage</b>, which depend on how much you use it"], acts: [see("Ask about support", "#order")] }),
    pay: () => ({ text: ["You pay <b>50% to start</b> and <b>50% on delivery</b>. You don't pay anything on this page. We agree the full price with you first, and work starts only after you say yes."], chips: ["How much does it cost?", "How do I order?"] }),
    price: () => ({ text: [faq("How much")], chips: ["Are there monthly costs?", "How do I order?"] }),
    time: () => ({ text: [soon()], chips: ["How do I order?", "How do I pay?"] }),
    who: () => ({ text: [faq("Who builds")] }),
    multiple: () => ({ text: [faq("Can I order more")], acts: [see("See all bots", "#products")] }),
    custom: () => ({ text: [faq("Can it be changed")], acts: [team("")] }),
    control: () => ({ text: [faq("Will the AI")] }),
    skill: () => ({ text: [faq("Do I need to know").replace(/^No\. /, "It is easy. ")] }),
    order: () => ({ text: ["Add the bots you want and send your order on WhatsApp. Our team will contact you to set up a call and agree a price for your business.", "Once you approve, we build and test the bots, then train your team."], acts: [see("See all bots", "#products"), see("Go to your order", "#order")] }),
    sample: () => ({ text: ["The demos use sample data. They show how each product works, not a real customer's results."], acts: [see("Watch the demos", "#demo")] }),
    demo: () => ({ text: ["Every product has a short demo. Pick a problem in the list and press play."], acts: [see("Watch the demos", "#demo")] }),
    industries: () => ({ text: ["<b>E-commerce</b> is open now. <b>Restaurants, clinics, real estate, salons and gyms, and coaching and tuition</b> open next, and you can already watch their demos.", "Manufacturing, agencies and professional services come after these."], chips: D.industries.map((i) => i.name) }),
    products: () => ({ text: [`We have ${products.length} bots. Choose your business to see the ones that fit.`], acts: [see("See all bots", "#products")], chips: D.industries.map(i => i.name) }),
    self: () => ({ text: ["I am <b>Ezu</b>, a small flying bot. Not a human, but I try to be good company.", "I know this website well and nothing else. For anything more, our team is on WhatsApp."], acts: [team("")], chips: ["What do you sell?", "How do I order?"] }),
    about: () => ({ text: ["EzyDhandha is an online store for AI agents and automations. Tell us what slows your business down, watch a short demo, and our team builds it for you.", "And I am Ezu. I show people around."], chips: ["What do you sell?", "How do I order?"] })
  };
  const trade = (id) => ({ text: [ind(id).open ? `Good news, ${ind(id).name} is open now. What would you like help with?` : `${opens(ind(id))} These demos are ready to watch now:`], acts: shelf(id), small: true, industry: id });
  const adding = q => /^(please )?add\b|\badd (it|this|that)\b|\bto (?:(?:my|the) (?:order|cart)|cart)\b|\b(want|like) to (buy|order)\b|i want (it|this)\b/.test(q);
  const forProduct = (p, topic, q) => {
    if (topic === "demo") return { text: [`Here is the short demo of <b>${p.name}</b>.`], acts: [demo(p)], product: p };
    if (/what (do|will) i get|\bgive(s)? me\b|\bincluded?\b/.test(q)) return { text: [`With <b>${p.name}</b> you get: ${p.get}.`], acts: [demo(p)], product: p };
    if (/what.*(need|want|give|require|provide)|(need|want) from me|\brequire/.test(q)) return { text: [`For <b>${p.name}</b>, you give us: ${p.need.charAt(0).toLowerCase() + p.need.slice(1)}.`, "We set everything up and train you."], acts: [demo(p)], product: p };
    if (/before|\bafter\b|what changes|benefit|how (will|does|can) it help|\bwhy\b/.test(q)) return { text: [`<b>Before:</b> ${p.before}`, `<b>After:</b> ${p.after}`], acts: [demo(p)], product: p };
    if (topic === "price") return { text: [`The price of <b>${p.name}</b> depends on your business. Our team will arrange a call and agree a quote with you before work starts.`, status(p)], acts: [add(p), team(`I would like to know about ${p.name}.`)], product: p };
    if (topic === "time") return { text: [p.days ? `<b>${p.name}</b> is ready in about ${p.days} days.` : soon()], product: p };
    if (adding(q)) return { text: [`Press the button to add <b>${p.name}</b> to your order.`, status(p)], acts: [add(p)], product: p };
    return null;
  };
  const sorry = (raw) => ({ text: [say("sorry", ["That one is outside my little world. I only know EzyDhandha: our products, demos, prices and ordering.", "I wish I could help with that, but I only know this website. Ask me about our products, prices or ordering.", "I would only be guessing there. EzyDhandha is what I know well: products, demos, prices and ordering."])], chips: ["What do you sell?", "How much does it cost?", "How do I order?"], miss: true });

  D.answer = (raw, ctx = {}) => {
    const q = tidy(raw);
    if (!q) return sorry(raw);
    if (/^how are you/.test(q)) return { text: ["Light as a feather, thank you! How is your business going?"], chips: ["What do you sell?", "How do I order?"] };
    ctx = { product: byId(ctx.product?.id), name: ctx.name };
    const me = ctx.name ? `, ${ctx.name}` : "";
    const called = q.match(/^(?:hi |hello |hey )?(?:my name is|call me|myself) ([a-z]{2,16})\b/);
    if (called) { const n = called[1].charAt(0).toUpperCase() + called[1].slice(1); return { text: [`Nice to meet you, ${n}! I am Ezu.`, "What kind of business do you run?"], chips: ["An online shop", "A restaurant", "A clinic", "Real estate"], name: n }; }
    if (/^(hi+|hello|hey|hii|namaste|good (morning|afternoon|evening))( there| ezy| ezu)?$/.test(q)) return { text: [`${daytime()}${me}! I am Ezu.`, "What can I help you with today?"], chips: ["What do you sell?", "Which one fits my shop?", "How much does it cost?"] };
    if (/^(yes|yeah|yep|yup|sure|ok(ay)? (show|yes)|please|show me|go ahead)( please)?$/.test(q) && ctx.product) return { text: [say("here", ["Here you go.", "Great, let me take you there."])], acts: [demo(ctx.product)], product: ctx.product };
    if (/^(yes|yeah|yep|sure)$/.test(q)) return { text: ["Great! What would you like to know more about?"], chips: ["What do you sell?", "How do I order?"] };
    if (/^(no|nope|nah|not now|later|nothing)( thanks| thank you)?$/.test(q)) return { text: [say("no", ["No problem. I am here if you need me.", "All right. Take your time and look around."])] };
    if (/you (are|re) (so |very |really )?(cute|nice|good|smart|funny|great|helpful|cool)|love you|good bot/.test(q)) return { text: ["That made my wings flutter. Thank you!", "What shall we look at next?"], chips: ["What do you sell?", "Which one fits my shop?"] };
    if (/^(ok(ay)? )?(thanks?|thank you|thx|great|ok(ay)?|cool|nice|good|perfect|awesome|got it)\b.{0,12}$/.test(q)) return { text: [say("thanks", [`You are welcome${me}!`, `Happy to help${me}.`, `Any time${me}.`])], product: ctx.product };
    if (/^(bye|goodbye|see you|good night)\b/.test(q)) return { text: [`Bye${me}! Come back any time. I will be flying around.`] };
    if (/stupid|useless|idiot|\bdumb\b|bad bot|not helpful|you dont understand/.test(q)) return { text: ["Sorry about that. Try asking in a few simple words, or let our team help you."], acts: [team("")] };

    const trd = Object.keys(trades).find((k) => trades[k].test(q));
    if (/^(?:please )?(?:(?:open|see|show(?: me)?|view|go to) )?(?:(?:my|the) )?(?:cart|order)$/.test(q)) {
      return { text: ["You can review your choices before sending."], acts: [see("See your order", "#order")] };
    }
    // "Add it to my cart" is about the last bot we discussed, even when
    // another product contains the word "cart".
    const lookup = adding(q) ? q.replace(/\bto (?:(?:my|the) )?cart\b/g, "") : q;
    const score = p => (names[p.id] || []).reduce((n, [r, v]) => n + (r.test(lookup) ? v : 0), 0);
    // Match catalog names first. Words such as "quote" and "price" can be part of a name.
    const named = index.find(item => q === item.name || q === item.problem);
    if (named) return card(named.p, q !== named.name);
    const match = index.find(item => (" " + q + " ").includes(" " + item.name + " "));
    const exact = match?.p;
    const ranked = exact ? [[exact, 1]] : products.map(p => {
      const s = score(p);
      return [p, s && s + (p.industry === trd ? 1 : 0)];
    }).filter(([, s]) => s > 1).sort((a, b) => b[1] - a[1]);
    const asked = (match ? q.replace(match.name, "") : q).replace(/\bcash on delivery\b/g, "cod").replace(/\s+/g, " ").trim();
    let topic = (topics.find(([, r]) => r.test(asked)) || [])[0];
    const best = ranked[0] && ranked[0][0];
    if (topic === "pay" && /how much/.test(asked)) topic = "price";
    if (best && /\bdemo\b/.test(asked) && !["sample", "human"].includes(topic)) topic = "demo";
    // "Supplier prices keep changing" is a problem, not a question about our price
    if (topic === "price" && best && !exact && !/how much|\bcost|pricing|price (of|for)/.test(asked)) {
      if (best.id === "price-monitoring" || best.id === "flat-shortlist" && /budget/.test(asked)) topic = null;
    }

    if (offTopic.test(best?.industry === "coaching" ? q.replace(/\bmaths?\b/g, "") : q)) return sorry(raw);
    if (topic === "human") return replies.human();
    // "Cancelled slots" is a problem we solve, "cancel my order" is not
    const own = best && { returns: /\brefunds\b/g, "review-request": /\breviews?\b/g, "waiting-list": /\bcancel(l?ed|lations?)\b/g }[best.id];
    const detail = best?.id === "trial-class" ? asked.replace(/\btrial (class|lesson|session)\b/g, "") :
      own && !exact ? asked.replace(own, " ") : asked;
    if (notSaid.test(detail) || /\bcrm\b|compatible with|sync(s)? with|connect(s)? to/.test(detail)) return { text: [say("unsure", ["The website doesn't say, and I don't want to guess. Our team can tell you.", "Good question. I don't have that written down, so please ask our team."])], acts: [team(raw.trim())], miss: true };

    // "How much is it?" right after talking about a product
    const p = best || (ctx.product && (adding(q) || /\b(it|this|that|one)\b/.test(q) || q.split(" ").length < 8) ? ctx.product : null);
    if (p && !["multiple", "compare", "difference"].includes(topic)) {
      const r = forProduct(p, topic, asked);
      if (r) return r;
      if (best) {
        const story = !exact && q.split(" ").length > 3 && !/^(what|how|do|does|can|is|are|which|tell|show)\b/.test(q);
        const near2 = ranked.filter(([, s]) => s === ranked[0][1]);
        if (near2.length > 1 && near2.length < 5) return { text: [say("two", ["Two or more helpers fit that. Which sounds closer?", "I would look at these:"])], acts: near2.map(([x]) => ({ label: x.name, say: x.name })), small: true };
        return card(best, story);
      }
    }
    if (trd && (!topic || ["choose", "products", "industries", "about", "demo"].includes(topic))) return trade(trd);
    if (later.test(q)) return { text: ["Manufacturing, agencies and professional services come after restaurants, clinics and real estate.", faq("My industry")], acts: [team(raw.trim())] };
    if (otherTrades.test(q)) return { text: [faq("My industry")], acts: [team(raw.trim())] };
    if (topic) return replies[topic]();
    return sorry(raw);
  };
  if (typeof document === "undefined") return;

  /* ---------- the chat window ---------- */
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const plane = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12L20 4l-5 16-4-6z"/><path d="M20 4l-9 10"/></svg>';
  document.body.insertAdjacentHTML("beforeend", `
    <section class="chat" id="chat" role="dialog" aria-labelledby="chat-h" hidden>
      <header><img id="ezu-face" alt="" hidden><div><h2 id="chat-h">Ezu</h2><p>Your EzyDhandha guide</p></div>
        <button type="button" class="still-btn" id="still" aria-pressed="false" hidden>Stop flying</button>
        <button type="button" class="icon-btn" id="chat-x" aria-label="Close the chat">${D.icon("close")}</button></header>
      <div class="log-box" id="chat-log" role="log" aria-live="polite" tabindex="0" aria-label="Chat messages"></div>
      <form id="chat-form"><input id="chat-in" type="text" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Ask Ezu anything about us" aria-label="Your question"><button type="submit" class="icon-btn go" aria-label="Send">${plane}</button></form>
    </section>`);
  const $ = (s) => document.querySelector(s);
  const box = $("#chat"), log = $("#chat-log"), input = $("#chat-in"), ask = $("#ask");
  const tell = (what) => dispatchEvent(new CustomEvent("ezd-chat", { detail: what }));
  const storageKey = "ezd-chat-v1";
  const limit = 30;
  let ctx = {}, timer, turns = [];

  const row = (who) => { const d = document.createElement("div"); d.className = who; log.append(d); return d; };
  const down = (el) => log.scrollTo({ top: el ? el.offsetTop - 14 : log.scrollHeight, behavior: calm ? "auto" : "smooth" });

  // The only formatting in Ezu's answers is bold and line breaks. Never parse
  // a stored string as HTML, even if it was originally written by Ezu.
  function paragraph(text) {
    const p = document.createElement("p");
    let parent = p;
    for (const part of text.split(/(<b>|<\/b>|<br>)/g)) {
      if (part === "<b>") { parent = document.createElement("b"); p.append(parent); }
      else if (part === "</b>") parent = p;
      else if (part === "<br>") parent.append(document.createElement("br"));
      else parent.append(part);
    }
    return p;
  }

  function render(r) {
    log.querySelectorAll(".chips").forEach((c) => c.remove());
    const d = row("bot-m");
    d.append(...r.text.filter(Boolean).map(paragraph));
    const chosen = D.cart ? D.cart() : [];
    if (r.acts) {
      const a = document.createElement("div"); a.className = "acts" + (r.small ? " tight" : ""); d.append(a);
      r.acts.forEach((x) => {
        const el = document.createElement("button");
        el.className = "btn small";
        el.type = "button";
        el.textContent = x.add && chosen.includes(x.add) ? "See your order" : x.label;
        el.onclick = () => {
          if (x.say) return send(x.say);
          if (x.add && !D.cart().includes(x.add)) {
            D.toggle(x.add);
            el.textContent = "See your order";
            return;
          }
          if (x.ask) {
            const note = $("#note");
            note.value = [note.value.trim(), x.ask].filter(Boolean).join(" ").slice(0, note.maxLength);
            note.dispatchEvent(new Event("input"));
          }
          close(false);
          if (x.go) D.show(x.go);
          else D.goTo(x.href || "#order");
        };
        a.append(el);
      });
    }
    if (r.chips) {
      const c = document.createElement("div"); c.className = "chips"; log.append(c);
      r.chips.forEach((t) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => send(t); c.append(b); });
    }
    return d;
  }
  function greet() {
    render({
      text: [`${daytime()}! I am <b>Ezu</b>.`, "I can help you choose a bot, watch a demo or place an order. What would you like to do?"],
      chips: ["What do you sell?", "Which one fits my shop?", "How much does it cost?", "How do I order?"]
    });
  }

  // Keep a bounded, per-tab transcript. Each question carries its prior context
  // so the first remaining turn still works after older ones roll off.
  function record(question, r) {
    turns.push({ question, lines: r.text, previous: ctx.product?.id, name: ctx.name, product: r.product?.id });
    turns = turns.slice(-limit);
    if (!r.miss) ctx = { product: r.product, name: r.name || ctx.name };
  }

  function save(question, r) {
    record(question, r);
    try { sessionStorage.setItem(storageKey, JSON.stringify(turns)); } catch { /* private browsing */ }
  }

  function restore() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(storageKey)); } catch { return; }
    if (!Array.isArray(saved)) return;
    clearTimeout(timer);
    timer = 0;
    turns = [];
    ctx = {};
    log.replaceChildren();
    for (const t of saved.slice(-limit)) {
      if (typeof t?.question !== "string" || !t.question.trim() || t.question.length > 200) continue;
      if (!turns.length) greet();
      ctx = { product: byId(t.previous), name: typeof t.name === "string" && /^[A-Z][a-z]{1,15}$/.test(t.name) ? t.name : "" };
      row("me-m").textContent = t.question;
      // Recreate actions and suggestions from the current catalog. Storage
      // supplies no URLs, callbacks, product objects or button definitions.
      const r = D.answer(t.question, ctx);
      if (r.product?.id === t.product && Array.isArray(t.lines) && t.lines.length > 0 && t.lines.length <= 8 &&
          t.lines.every(line => typeof line === "string" && line.length <= 1500)) r.text = t.lines;
      render(r);
      record(t.question, r);
    }
  }

  function send(text) {
    text = text.trim().slice(0, 200); if (!text || timer) return;
    log.querySelectorAll(".chips").forEach((c) => c.remove());
    const mine = row("me-m"); mine.textContent = text;
    input.value = "";
    const wait = row("bot-m wait"); wait.innerHTML = '<i></i><i></i><i></i><span class="sr">Looking it up</span>';
    down(); tell("think");
    const r = D.answer(text, ctx);
    save(text, r); // Page navigation can happen before the typing animation finishes.
    timer = setTimeout(() => {
      timer = 0; wait.remove();
      render(r); down(mine); tell("talk");
    }, calm ? 80 : Math.min(1700, 520 + r.text.join("").length * 4));
  }

  restore();
  window.addEventListener("pageshow", e => { if (e.persisted) restore(); });
  function open() {
    box.hidden = false; ask.hidden = true; $("#dock").classList.add("shut"); ask.setAttribute("aria-expanded", "true");
    if (!log.children.length) greet();
    else log.scrollTop = log.scrollHeight;
    // On phones the keyboard would cover the first message, so wait for a tap there
    (matchMedia("(hover: hover)").matches ? input : box.querySelector("#chat-x")).focus({ preventScroll: true });
    tell("open");
  }
  function close(back = true) { box.hidden = true; ask.hidden = false; $("#dock").classList.remove("shut"); ask.setAttribute("aria-expanded", "false"); if (back) ask.focus({ preventScroll: true }); tell("close"); }
  ask.onclick = open;
  $("#chat-x").onclick = () => close();
  $("#chat-form").onsubmit = (e) => { e.preventDefault(); send(input.value); };
  box.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  input.addEventListener("input", () => tell("listen"));
  D.chat = { open, close, send, get isOpen() { return !box.hidden; } };
})();
