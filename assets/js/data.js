/* ============================================================
   EzyDhandha: everything you will want to edit is in this file.
   ============================================================ */

window.EZD = {
  // 1. YOUR WHATSAPP NUMBER. Country code first, digits only. Example: "919876543210"
  //    While this is empty, the order button opens WhatsApp without a chosen contact.
  whatsapp: "",

  // 2. PRICES AND DELIVERY DAYS are set per product below:
  //    price: 25000  -> shows "₹25,000"      days: 7 -> shows "Ready in 7 days"
  //    Leave them as null and the site says the price is agreed before work starts.

  industries: [
    { id: "ecommerce",  sign: "Shop", name: "E-commerce",  open: true  },
    { id: "restaurant", sign: "Food", name: "Restaurants", open: false },
    { id: "clinic",     sign: "Care", name: "Clinics",     open: false },
    { id: "realestate", sign: "Homes", name: "Real estate", open: false },
    { id: "salons", sign: "Salon or gym", name: "Salons and gyms", open: false },
    { id: "coaching", sign: "Coaching or tuition", name: "Coaching and tuition", open: false }
  ],

  // Demo colours, all from the red theme: [background, deep shade, text on background, label colour]
  colors: {
    red:    ["#E51806", "#7A0A00", "#FFFFFF", "#E51806"],
    flame:  ["#FF6F2C", "#A82C00", "#0A0A0A", "#A82C00"],
    amber:  ["#FFA04D", "#B83A00", "#0A0A0A", "#B83A00"],
    silver: ["#E6E6E9", "#C41304", "#0A0A0A", "#C41304"]
  },

  products: [
    /* ---------------- E-COMMERCE ---------------- */
    {
      id: "whatsapp-sales", sign: "Chat", industry: "ecommerce", name: "WhatsApp Sales Agent",
      color: "red", icon: "chat", price: null, days: null,
      problem: "Customers message at night and nobody replies",
      line: "Answers customers, shows products and takes the order on WhatsApp.",
      before: "Messages wait until morning. By then the customer has bought from someone else.",
      after: "Every message gets a reply straight away, day or night.",
      need: "Your WhatsApp account, product photos, live stock, prices, matching items, payment options and delivery times",
      get: "An assistant on your WhatsApp that talks, sells and passes orders to you",
      beats: ["A customer asks a question at 11:40 pm", "The AI checks stock and offers the full set", "You wake up to a confirmed order"],
      scene: "shopChat",
      demo: {
        question: "Got the grey zip hoodie in L?",
        reply: "Yes. ₹2,499 in L, delivered in 3 days.",
        offer: "Matching sweats are ₹1,999. Want both?",
        answer: "Yes, both in L. Cash on delivery.",
        saved: "Order confirmed · ₹4,498"
      }
    },
    {
      id: "outfit-builder", sign: "Fit", industry: "ecommerce", name: "Outfit Builder",
      color: "flame", icon: "outfit", price: null, days: null,
      problem: "Shoppers buy one thing and leave",
      line: "Builds a full outfit around what the shopper likes.",
      aliases: ["Complete the look", "Style a hoodie", "Matching clothes", "Cross-sell"],
      before: "Someone likes a hoodie but has to hunt for trousers and shoes to match.",
      after: "They see a matching outfit in stock, check the total and choose whether to add all three items.",
      need: "Your catalogue, prices, live stock, product photos, matching rules and access to the shopping cart",
      get: "An outfit suggestion with item prices and a button to add the whole look",
      beats: ["A shopper picks a hoodie", "Matching sweats and sneakers appear", "The shopper adds the full outfit"],
      scene: "outfit",
      demo: {
        question: "What goes with this hoodie?",
        items: [
          ["Grey hoodie", 2499, "hoodie-cut"],
          ["Black sweatpants", 1999, "sweats-cut"],
          ["White sneakers", 1499, "sneaker-cut"]
        ]
      }
    },
    {
      id: "drop-alerts", sign: "Drops", industry: "ecommerce", name: "Drop Alerts",
      color: "red", icon: "bell", price: null, days: null,
      problem: "New stock lands and nobody knows",
      line: "Tells shoppers who signed up the moment a drop goes live.",
      aliases: ["New arrivals", "Stock alerts", "Product launch", "Restock notifications"],
      before: "A shopper asks when a jacket will arrive. You have to find their message again on launch day.",
      after: "Shoppers who opted in get a WhatsApp alert when the jacket goes live. Stock updates when a shopper confirms an order.",
      need: "Sign-ups with WhatsApp consent, live stock, your drop times and access to save orders",
      get: "WhatsApp alerts for new drops and an order record for each confirmed purchase",
      beats: ["A shopper opts in to alerts", "The jacket goes live at 7 pm", "The shopper confirms a size M"],
      scene: "launchAlert",
      demo: { photo: "camo-shop.jpg", time: "7 pm", stock: 12, size: "M" }
    },
    {
      id: "instagram-dm", sign: "DM", industry: "ecommerce", name: "Instagram DM Seller",
      color: "red", icon: "camera", price: null, days: null,
      problem: "People comment price and disappear",
      line: "Answers a price question in a direct message and takes the order.",
      aliases: ["Instagram comments", "Price in DM", "Instagram seller", "Social selling"],
      before: "A shopper asks for a price under a post and waits for you to see it.",
      after: "They get the price privately, choose an available size and confirm their order.",
      need: "Your Instagram business account, product posts, prices, live stock and order system",
      get: "Replies to product questions and a record of each confirmed order",
      beats: ["A shopper comments on a post", "They get the price in a DM", "They confirm the size and order"],
      scene: "directSale",
      demo: { post: "Black hoodie", photo: "black-hoodie-cut", price: "₹2,499", size: "M" }
    },
    {
      id: "cart-recovery", sign: "Cart", industry: "ecommerce", name: "Cart Recovery",
      color: "amber", icon: "cart", price: null, days: null,
      problem: "People add to cart, then leave without paying",
      line: "Reminds customers about their cart and helps them finish the order.",
      before: "The customer leaves. You never find out why.",
      after: "A polite reminder goes out and any doubt gets answered.",
      need: "Carts, payment updates, WhatsApp consent, your size chart and exchange rules",
      get: "Automatic follow-ups on the carts people left behind",
      beats: ["A customer leaves without paying", "The AI sends a friendly reminder", "The customer comes back and pays"],
      scene: "basket",
      demo: { item: "White sneakers", price: "₹1,499", size: "6" }
    },
    {
      id: "size-finder", sign: "Size", industry: "ecommerce", name: "Size Finder",
      color: "silver", icon: "ruler", price: null, days: null,
      problem: "People ask about size, then don't buy",
      line: "Suggests a size from your chart and the fit the shopper wants.",
      aliases: ["Size guide", "Size chart", "Sizing help", "Loose fit", "What size should I buy?"],
      before: "Someone who usually wears M wants a loose hoodie but can't tell which size to buy.",
      after: "They see a suggested size in stock, the garment measurement and a button to add it to their cart.",
      need: "Your size chart, live stock, exchange rules and access to the shopping cart",
      get: "A size suggestion based on the shopper's usual size, preferred fit and your measurements",
      beats: ["The shopper usually wears M", "They choose a loose fit", "They add the hoodie in L"],
      scene: "measure",
      demo: {
        photo: "hoodie-cut", usual: "M", fit: "Loose fit", suggested: "L",
        chest: { M: 112, L: 118, XL: 124 }
      }
    },
    {
      id: "buyer-offers", sign: "Offers", industry: "ecommerce", name: "Buyer Offer Management",
      color: "flame", icon: "tag", price: null, days: null,
      problem: "Bargaining with every buyer eats my day",
      line: "Handles price offers for you and never goes below your limit.",
      before: "The same bargaining, message after message, all day.",
      after: "The AI replies to offers inside the limits you set.",
      need: "Your catalogue, stock, minimum prices, discounts, delivery fees and dispatch cutoffs",
      get: "Offers answered, deals closed, and nothing sold below your limit",
      beats: ["A buyer asks for a lower price", "The AI checks the limit you set", "The deal closes at a price you like"],
      scene: "bargain",
      demo: { item: "Two handbags", offer: "₹2,000", limit: "₹2,200" }
    },
    {
      id: "product-photo", sign: "Photo", industry: "ecommerce", name: "Product Photography",
      color: "silver", icon: "camera", price: null, days: null,
      problem: "A photoshoot costs too much for every new product",
      line: "Turns one phone photo into clean, ready-to-post product pictures.",
      before: "Book a studio, a model and a photographer for every new design.",
      after: "Click one photo on your phone and get a full set of pictures.",
      need: "One clear phone photo of each product",
      get: "Studio, street, drop-day and close-up pictures",
      beats: ["You click one photo on your phone", "The AI builds new backgrounds and light", "You get a full set of product pictures"],
      scene: "studio",
      demo: { shots: ["White", "Soft grey", "Black", "Detail"] }
    },
    {
      id: "social-media", sign: "Social", industry: "ecommerce", name: "Social Media Marketing",
      color: "silver", icon: "calendar", price: null, days: null,
      problem: "I never get time to post on social media",
      line: "Plans, writes and schedules your posts. You just approve.",
      before: "Post once, get busy, then go silent for three weeks.",
      after: "A full week is ready in one go and waits for your yes.",
      need: "Your brand details, approved photos, offers, customer quotes and access to schedule posts",
      get: "A weekly plan with captions and pictures",
      beats: ["You share your products and style", "The AI fills your week with posts", "You approve and they go out on time"],
      scene: "feed",
      demo: {
        posts: [["Mon", "hoodie-shop"], ["Tue", "shoe"], ["Wed", "folded"], ["Thu", "kurta-shop"], ["Fri", "bag"], ["Sat", "camo-shop.jpg"]],
        caption: "This weekend, get free delivery on two red handbags."
      }
    },
    {
      id: "marketplace-listing", sign: "Listing", industry: "ecommerce", name: "Marketplace Listing",
      color: "amber", icon: "list", price: null, days: null,
      problem: "Listing products one by one takes forever",
      line: "Writes the title, points and details for your online listings.",
      before: "Type the same details again for every marketplace.",
      after: "Give a photo and a few words. The listing writes itself.",
      need: "A product photo, fabric, fit, sizes and the care instructions you checked on the label",
      get: "Complete listings ready to check and upload",
      beats: ["You give a photo and a few words", "The AI writes the full listing", "You check it and upload"],
      scene: "catalogue",
      demo: {
        input: "Red cotton kurta, M to XXL. I checked the label: machine wash.",
        title: "Women's Red Printed Cotton Kurta, M to XXL",
        points: ["Printed cotton in red", "Sizes M, L, XL and XXL", "Machine washable"]
      }
    },
    {
      id: "lead-generation", hidden: true, sign: "Leads", industry: "ecommerce", name: "Lead Generation",
      color: "silver", icon: "users", price: null, days: null,
      problem: "I need more people to sell to",
      line: "Finds likely buyers and sorts them so you call the best ones first.",
      before: "Buy a random list and call everyone on it.",
      after: "Start your day with a short list of good matches.",
      need: "Your ideal buyer profile and access to buyer enquiries and shop details",
      get: "A sorted list of leads with the reason each one fits",
      beats: ["You describe your ideal customer", "The AI finds and scores matches", "You call the best leads first"],
      scene: "board",
      demo: {
        title: "Boutiques that may buy wholesale",
        rows: [
          ["users", "Store in Jaipur", "22 Dec · “Need 80 cotton kurtas”", "Checking", "Top match"],
          ["users", "Boutique in Pune", "Sells cotton kurtas", "Checking", "Good match"],
          ["users", "Boutique in Indore", "Two ethnic wear shops", "Checking", "Good match"],
          ["users", "Shop in Nagpur", "Sells footwear only", "Checking", "Not a match"]
        ],
        note: "Call Jaipur first. The buyer asked for 80 kurtas."
      }
    },
    {
      id: "seo-audit", hidden: true, sign: "Search", industry: "ecommerce", name: "SEO Audit",
      color: "flame", icon: "search", price: null, days: null,
      problem: "My website doesn't show up on Google",
      line: "Checks your website and lists what to fix, in order.",
      before: "You know something is wrong, but not what.",
      after: "A clear list, starting with the fixes that matter most.",
      need: "Your website address",
      get: "A score, a list of problems and how to fix each one",
      beats: ["You give us your website address", "The AI checks every page", "You get a fix list, biggest first"],
      scene: "audit",
      demo: {
        score: 58, rows: [["12 pages have no title", "Fix first"], ["Pictures load slowly", "Fix next"], ["8 links are broken", "Fix next"], ["Mobile view is good", "All good"]],
        page: "/red-cotton-kurta", suggestedTitle: "Red Cotton Kurta for Women | M to XXL"
      }
    },
    {
      id: "cod-check", sign: "Cash", industry: "ecommerce", name: "COD Confirmation",
      color: "silver", icon: "cash", price: null, days: null,
      problem: "Cash on delivery parcels keep coming back",
      line: "Asks buyers to confirm cash on delivery orders before you ship.",
      before: "You pay to send the parcel, then pay again to bring it back.",
      after: "You see which buyers confirmed, asked for changes or haven’t replied.",
      need: "Access to edit new orders, your pricing and COD rules, and WhatsApp consent at checkout",
      get: "A list of COD orders confirmed by the customer",
      beats: ["A cash on delivery order comes in", "The AI checks the order and address", "You pack only what is confirmed"],
      scene: "parcel",
      demo: { item: "Red handbag", address: "Kothrud, Pune", price: 1100 }
    },
    {
      id: "returns", sign: "Swap", industry: "ecommerce", name: "Returns & Exchange",
      color: "flame", icon: "repeat", price: null, days: null,
      problem: "Every size exchange takes ten messages",
      line: "Handles returns and size exchanges by your rules.",
      before: "Long chats about size, pickup and refund, one customer at a time.",
      after: "The customer gets an answer and the pickup gets booked.",
      need: "Orders with delivery dates and addresses, your returns policy, live stock and courier booking access",
      get: "Exchanges sorted, with a list you can check",
      beats: ["A customer wants a different size", "The AI checks your rules and stock", "The pickup is booked"],
      scene: "exchange",
      demo: { item: "Red cotton kurta", from: "M", to: "L", pickup: "Tomorrow, 10 am to 1 pm" }
    },
    {
      id: "order-management", hidden: true, sign: "Orders", industry: "ecommerce", name: "Order Management",
      color: "red", icon: "box", price: null, days: null,
      problem: "Orders from different places get mixed up",
      line: "Brings all orders into one list and updates customers by itself.",
      before: "Orders in WhatsApp, the website and a notebook.",
      after: "One list. Everyone knows what to pack today.",
      need: "Access to incoming orders, buyer messages, packing updates and dispatch controls",
      get: "One order list, automatic updates and alerts for problems",
      beats: ["Orders come in from everywhere", "The AI sorts and updates each one", "You see one clean list"],
      scene: "board",
      demo: {
        title: "Today's orders",
        rows: [
          ["chat", "Order 1041", "From WhatsApp", "New", "Packed"],
          ["cart", "Order 1042", "From website", "New", "Shipped"],
          ["box", "Order 1043", "From marketplace", "New", "Address missing"],
          ["chat", "Order 1044", "From WhatsApp", "New", "Packed"]
        ],
        note: "Order 1043 · Address requested. Dispatch on hold until the buyer replies."
      }
    },
    {
      id: "price-monitoring", hidden: true, sign: "Prices", industry: "ecommerce", name: "Supplier & Price Monitoring",
      color: "red", icon: "scale", price: null, days: null,
      problem: "Supplier prices change and I find out late",
      line: "Tracks supplier prices and tells you when one goes up or down.",
      before: "You notice the new price after placing the order.",
      after: "You get an alert the day it changes.",
      need: "Your supplier quotes, the items you buy and access to price updates",
      get: "Price alerts and a simple comparison",
      beats: ["You share suppliers and items", "The AI checks their prices", "You hear about changes the same day"],
      scene: "board",
      demo: {
        title: "Cotton fabric, per metre",
        rows: [
          ["scale", "Supplier 1", "Was ₹140", "Checking", "₹140, same"],
          ["scale", "Supplier 2", "Was ₹138", "Checking", "₹129, lower"],
          ["scale", "Supplier 3", "Was ₹145", "Checking", "₹156, higher"],
          ["scale", "Supplier 4", "Was ₹142", "Checking", "₹142, same"]
        ],
        note: "Supplier 2 is now the lowest at ₹129 a metre."
      }
    },
    {
      id: "sales-analytics", hidden: true, sign: "Sales", industry: "ecommerce", name: "Sales & Analytics",
      color: "amber", icon: "chart", price: null, days: null,
      problem: "I don't know why sales went up or down",
      line: "Ask about your sales in normal words and get a clear answer.",
      before: "Open five reports, export to Excel, still guess the reason.",
      after: "Ask one question and read one simple answer.",
      need: "Access to your sales and stock data",
      get: "Daily numbers, reasons and what to do next",
      beats: ["You ask a question in normal words", "The AI reads your sales data", "You get the reason and the next step"],
      scene: "chart",
      demo: {
        q: "Why were sales low on Thursday?",
        bars: [["Mon", 62], ["Tue", 70], ["Wed", 74], ["Thu", 31], ["Fri", 68], ["Sat", 92], ["Sun", 86]], low: 3,
        a: "The red kurta in size M sold out at 2 pm.",
        todo: "Size M sold 40 last week. Stock now 0. Reorder 40 for one week."
      }
    },
    {
      id: "ugc-ads", hidden: true, sign: "Video", industry: "ecommerce", name: "UGC Ad Generator",
      color: "flame", icon: "video", price: null, days: null,
      problem: "I need new video ads every week",
      line: "Makes short, creator-style video ads from your product details.",
      before: "Find creators, send samples, wait for the video, then ask for changes.",
      after: "Share the product and get several ad versions to choose from.",
      need: "Product photos and the main benefits",
      get: "Short vertical video ads with different openings to test",
      beats: ["You share the product and its benefits", "The AI writes and creates the video", "You get versions to test as ads"],
      scene: "reel",
      demo: {
        lines: [["Opening", "My skin felt dry every winter."], ["Product", "Then I tried this face cream."], ["Ending", "Get yours today."]],
        hooks: ["Opens with a problem", "Opens with a question", "Opens with the product"]
      }
    },
    {
      id: "competitor-ads", hidden: true, sign: "Rivals", industry: "ecommerce", name: "Competitor Ad Intelligence",
      color: "red", icon: "eye", price: null, days: null,
      problem: "I want to know what ads my competitors run",
      line: "Watches competitor ads and tells you what they are pushing.",
      before: "Scroll social media for hours and take screenshots.",
      after: "Get a short summary of what changed and ideas you can use.",
      need: "Names of the brands you compete with",
      get: "A regular report on their ads, offers and new angles",
      beats: ["You give us the brand names", "The AI watches their public ads", "You get a summary with ideas"],
      scene: "board",
      demo: {
        title: "Ads found this week",
        rows: [
          ["video", "Brand A", "Video ad, festive sale", "Reading", "New offer"],
          ["camera", "Brand B", "Photo ad, free shipping", "Reading", "Running 30 days"],
          ["video", "Brand C", "Customer review video", "Reading", "New angle"],
          ["tag", "Brand A", "Buy 2 get 1", "Reading", "Stopped"]
        ],
        note: "Idea for you: review videos are running the longest. Try one for your top product."
      }
    },

    /* ---------------- RESTAURANTS ---------------- */
    {
      id: "order-taking", sign: "Kitchen", industry: "restaurant", name: "Order-taking Agent",
      color: "red", icon: "bowl", price: null, days: null,
      problem: "We miss orders when the kitchen is busy",
      line: "Turns a confirmed food order into a kitchen ticket.",
      before: "A cook has to piece together the order, spice level and delivery address from messages.",
      after: "The customer confirms the details and the kitchen gets one printed ticket.",
      need: "Your menu, prices, delivery area, past orders and access to your kitchen ticket system",
      get: "Confirmed orders with quantities, preparation notes and delivery details",
      beats: ["A customer orders dinner", "They confirm the spice level and address", "The kitchen ticket prints"],
      scene: "kitchen",
      demo: {
        messages: ["2 paneer tikka and 4 butter naan please", "Medium spice, to Flat 302 like last time?", "Yes"],
        time: "6:14 PM", items: [[2, "Paneer tikka", "Medium"], [4, "Butter naan"]],
        address: ["Flat 302", "Lotus Apartments", "Sector 21"], total: 720,
        photo: "paneer-tikka"
      }
    },
    {
      id: "table-booking", sign: "Tables", industry: "restaurant", name: "Table Booking",
      color: "silver", icon: "calendar", price: null, days: null,
      problem: "We lose table bookings when the phone is busy",
      line: "Books a free table and records special requests.",
      before: "A family calls during the dinner rush and nobody picks up.",
      after: "A guest chooses an available time in chat. The booking and birthday note go straight into your diary.",
      need: "Your live booking diary, floor plan, table sizes, opening hours and booking rules",
      get: "A confirmed table, time, party size and any notes for your team",
      beats: ["A family asks for six seats", "They choose an earlier time", "Table 4 is booked for a birthday"],
      scene: "floorplan",
      demo: {
        request: "Table for six on Sunday at 8?",
        offer: "8 pm is full. How about 7:15 or 9?",
        reply: "7:15 please. It’s a birthday!",
        booking: "Table 4 booked · Sunday, 7:15 pm"
      }
    },
    {
      id: "catering-quote", sign: "Cater", industry: "restaurant", name: "Catering Quote",
      color: "flame", icon: "bowl", price: null, days: null,
      problem: "I lose party orders while I am serving",
      line: "Prices a group lunch for your kitchen to approve.",
      before: "An office needs a price while you’re serving lunch.",
      after: "Your kitchen gets the headcount, menu split and food total. You confirm availability and delivery before it goes out.",
      need: "Your packages, rates, minimum order, delivery rules and kitchen contact",
      get: "An itemised quote with the delivery place and time, ready for your approval",
      beats: ["An office needs 80 lunches", "The bot prices 68 regular and 12 Jain meals", "You check the date and delivery fee"],
      scene: "lunchquote",
      demo: {
        request: "80 lunches, 12 of them Jain please.",
        slot: "5 January · 1 pm", place: "Lake Plaza, Andheri East",
        meals: [["Regular", 68, 250], ["Jain", 12, 250]]
      }
    },
    {
      id: "restaurant-support", sign: "Guests", industry: "restaurant", name: "Customer Support Agent",
      color: "amber", icon: "headset", price: null, days: null,
      problem: "The same questions come in all day long",
      line: "Answers menu questions and passes special requests to staff.",
      before: "Staff leave the counter to answer the same five questions.",
      after: "Guests get answers from your menu and opening hours. Staff handle requests that need a decision.",
      need: "Your menu, timings, house rules and a staff contact for special requests",
      get: "Answers for guests and a message to your team when a guest needs help",
      beats: ["A guest asks about Sunday lunch", "The bot checks your menu and hours", "The manager gets a cake request"],
      scene: "guestchat",
      demo: {
        photo: "paneer-tikka",
        messages: ["Is this on the Sunday menu?", "Yes, paneer tikka from noon.", "Can you keep our cake chilled?", "I’ve asked the manager. I’ll let you know here."]
      }
    },
    {
      id: "review-request", sign: "Stars", industry: "restaurant", name: "Review Request",
      color: "amber", icon: "star", price: null, days: null,
      problem: "Guests forget to review their meal",
      line: "Sends one review link to guests who opt in at billing.",
      before: "Guests have feedback but don’t know where to leave it.",
      after: "After payment, each guest who agreed gets one WhatsApp message with your Google review link.",
      need: "Paid bill records, permission to contact each guest, your WhatsApp account and Google review link",
      get: "One invitation per opted-in guest and a record of who received it",
      beats: ["A guest pays and opts in", "They get a link by WhatsApp", "They choose to leave a review"],
      scene: "mealreview",
      demo: {
        items: [["Paneer tikka", 2, 280], ["Butter naan", 4, 40]],
        invite: "How was dinner?", review: "The naan came out piping hot. Our tikka took a while."
      }
    },
    {
      id: "bring-back-regulars", sign: "Regulars", industry: "restaurant", name: "Bring Back Regulars",
      color: "red", icon: "repeat", price: null, days: null,
      problem: "Our regulars haven’t been in for a while",
      line: "Reminds regulars about a reward they’re close to earning.",
      before: "Guests lose track of the stamps they’ve earned.",
      after: "Regulars who signed up for offers get a reminder. Their next paid lunch earns another stamp.",
      need: "Your visit and payment records, stamp rules, WhatsApp access and current opt-ins for offers",
      get: "A reminder for eligible guests and an updated stamp card after payment",
      beats: ["A regular last ate here 24 days ago", "They get the reminder they asked for", "A paid lunch earns the sixth stamp"],
      scene: "lunchclub",
      demo: {
        days: 24, reward: "Free chai", offer: "Free chai with your next lunch!",
        total: 6
      }
    },

    /* ---------------- CLINICS ---------------- */
    {
      id: "missed-call", sign: "Calls", industry: "clinic", name: "Missed Call",
      color: "red", icon: "phone", price: null, days: null,
      problem: "The phone rings while the front desk is busy",
      line: "Offers times on WhatsApp when a caller presses 1 after a missed call.",
      before: "The call rings out and the patient tries another clinic.",
      after: "The caller picks a time on WhatsApp and it goes straight into the diary.",
      need: "A “press 1 for WhatsApp” option on your line and a booking diary the bot and reception can both update",
      get: "Confirmed appointments in your front desk diary",
      beats: ["The call rings out and the caller presses 1", "The caller picks a time on WhatsApp", "The slot fills in your diary"],
      scene: "clinicCall",
      demo: { caller: "07", offer: "Sorry we missed you. 5:15 or 6:40 pm today?", reply: "5:15 please.", slot: "5:15 pm" }
    },
    {
      id: "appointments", sign: "Book", industry: "clinic", name: "Appointment Management",
      aliases: ["Checkup Reminder", "Check-up reminder", "Check up reminder"],
      color: "flame", icon: "calendar", price: null, days: null,
      problem: "Your front desk spends hours moving bookings",
      line: "Moves appointments and resets the reminder for the new time.",
      before: "Changing one visit takes three phone calls.",
      after: "The patient picks a free time and receives an updated appointment card.",
      need: "A shared diary, clinic hours, visit lengths, reminder times and permission to message patients on WhatsApp",
      get: "Bookings, changes and reminders tied to the same diary",
      beats: ["A patient asks for a later visit", "They accept an open evening slot", "The card and reminder update together"],
      scene: "clinicCard",
      demo: { request: "Can we move my visit to the evening?", offer: "5:30 pm is free. Shall I book it?", reply: "Yes, please.", day: "14", month: "May", before: "11:00 am", after: "5:30 pm", reminder: "3:30 pm" }
    },
    {
      id: "waiting-list", sign: "Slots", industry: "clinic", name: "Waiting List",
      color: "silver", icon: "users", price: null, days: null,
      problem: "Cancelled slots stay empty while patients wait",
      line: "Offers a cancelled slot to the next person on your waiting list.",
      before: "Someone cancels and nobody has time to call the others.",
      after: "The next patient gets the offer. Reception approves the change.",
      need: "A shared diary, a waiting list with permission to send WhatsApp messages and reception approval for swaps",
      get: "A waiting list that fills gaps with your front desk in control",
      beats: ["The 4 pm visit is cancelled", "The next patient accepts the offer", "Reception approves the swap"],
      scene: "clinicDiary",
      demo: { old: "R K", next: "S P", offer: "4 pm today just opened up. Want it?", reply: "Yes, I can be there." }
    },
    {
      id: "patient-enquiry", sign: "Help", industry: "clinic", name: "Patient Enquiry System",
      color: "red", icon: "question", price: null, days: null,
      problem: "Patients call to ask about hours and fees",
      line: "Answers routine questions and passes medical ones to staff.",
      before: "Reception answers the same calls all day.",
      after: "Patients get the hours and fees right away. Staff handle medical questions.",
      need: "Clinic hours, fees and a staff contact for callback requests",
      get: "Replies based on your clinic information and a callback queue for staff",
      beats: ["A patient asks about Saturday hours", "The bot checks your opening times", "A medical question goes to your staff"],
      scene: "clinicDesk",
      demo: { ask: "Are you open on Saturday?", hours: "Yes, from 9 am to 2 pm.", question: "Can I ask a medical question?", answer: "I’ll ask our clinic staff to call you." }
    },
    {
      id: "treatment-follow-up", sign: "Visits", industry: "clinic", name: "Treatment Follow-up",
      color: "red", icon: "calendar", price: null, days: null,
      problem: "The next visit is still unbooked",
      line: "Books the next visit in a plan your clinic has already set.",
      before: "Staff have to check each plan and chase the next booking.",
      after: "The patient confirms a time and the visit appears on the plan.",
      need: "Visit dates set by your staff, a shared diary and permission to send WhatsApp reminders",
      get: "A booking for the next visit and an updated plan for reception",
      beats: ["Visit two is due", "The patient accepts a free time", "Visit two of three is booked"],
      scene: "clinicPlan",
      demo: { offer: "Your next visit is due. Does 10 am on 21 May work?", reply: "Yes, book it please.", date: "21 May", time: "10 am" }
    },

    /* ---------------- REAL ESTATE ---------------- */
    {
      id: "flat-shortlist", sign: "Flats", industry: "realestate", name: "Flat Shortlist",
      color: "flame", icon: "pin", price: null, days: null,
      problem: "We show buyers flats they can’t afford",
      line: "Checks the full price, including parking, before a buyer travels.",
      before: "You drive across town before the buyer hears the full price.",
      after: "The buyer picks from flats that meet their budget and must-haves.",
      need: "Available flats, locations, sizes, parking costs and all other charges",
      get: "A shortlist for the buyer with the full price of each flat",
      beats: ["A buyer sets a ₹90 lakh limit", "The ₹92 lakh flat drops out", "The buyer gets two matches"],
      scene: "flatPrints",
      demo: {
        ask: "2 BHK in Thane, under ₹90 lakh with parking.",
        reply: "These two fit. Both prices include parking.",
        flats: [["A", 92], ["B", 88], ["C", 86]]
      }
    },
    {
      id: "lead-qualification", sign: "Buyers", industry: "realestate", name: "Lead Qualification",
      color: "amber", icon: "home", price: null, days: null,
      problem: "I don’t know which buyers to call first",
      line: "Records each buyer’s budget, loan status and plans before you call.",
      before: "You spend the first call asking the same questions every time.",
      after: "You know who wants to move soon and which flats to suggest.",
      need: "Your listings, screening questions, priorities and sales team contact",
      get: "A buyer enquiry card with the answers they gave and who should call first",
      beats: ["A buyer asks about a 2 BHK", "The buyer shares their plans", "The agent sees who to call first"],
      scene: "buyerFile",
      demo: {
        ask: "Is the 2 BHK in Thane still available?",
        reply: "₹90 lakh. Loan approved. Buying next month.",
        answers: [["Looking for", "2 BHK in Thane"], ["Budget", "Up to ₹90 lakh"], ["Buying in", "One month"], ["Loan approved?", "Buyer says yes"]]
      }
    },
    {
      id: "rent-reminder", sign: "Rent", industry: "realestate", name: "Rent Reminder",
      color: "silver", icon: "bell", price: null, days: null,
      problem: "Asking for rent every month is awkward",
      line: "Reminds tenants when rent is due and passes requests for more time to you.",
      before: "You chase payments and try to remember who asked to pay later.",
      after: "You approve a new date and the reminder moves with it.",
      need: "A rent diary we can update, tenants’ WhatsApp consent and the owner’s approval contact",
      get: "Rent reminders and a record of the date changes you approve",
      beats: ["Rent is due tomorrow", "The tenant asks for two days", "You approve the new date"],
      scene: "rentSlip",
      demo: {
        ask: "A reminder that rent is due tomorrow.",
        reply: "My salary comes on the 3rd. Can I pay then?",
        amount: "₹28,000", flat: "Flat 1204", oldDate: "1 Jun", newDate: "3 Jun"
      }
    },
    {
      id: "follow-up", sign: "Visits", industry: "realestate", name: "Follow-up Automation",
      color: "silver", icon: "repeat", price: null, days: null,
      problem: "We forget to follow up after visits",
      line: "Checks in after each viewing and alerts your agent when the buyer replies.",
      before: "A buyer wants a second look but nobody checks back.",
      after: "Your agent sees the reply and can arrange a return visit.",
      need: "Opted-in buyers, visit records, message templates, follow-up dates and your agent’s contact",
      get: "Scheduled messages that stop on reply, with the buyer’s answer sent to your agent",
      beats: ["Flat B is due for a follow-up", "The bot checks in", "Your agent sees the reply"],
      scene: "visitBook",
      demo: {
        ask: "Would you like another look at Flat B?",
        reply: "Yes, could I bring my family on Saturday?",
        visits: [["A", "Mon", "Closed"], ["B", "Tue", "Due today"], ["C", "Wed", "Tomorrow"]]
      }
    },
    {
      id: "site-visit-booking", sign: "Visit", industry: "realestate", name: "Site Visit Booking",
      color: "flame", icon: "calendar", price: null, days: null,
      problem: "It takes too many calls to fix a visit",
      line: "Books a free slot and sends the buyer a pin for the meeting point.",
      before: "The buyer and agent keep calling to agree on a time and where to meet.",
      after: "Both have the same time and a pin for the right gate.",
      need: "Your listings, meeting pins, agent calendars we can update and permission to message buyers",
      get: "A calendar booking for the agent and the confirmed time and meeting point for the buyer",
      beats: ["The buyer requests a visit", "The agent’s calendar is free", "The buyer gets the time and pin"],
      scene: "siteKeys",
      demo: {
        ask: "Could I see Flat B on Saturday at 11 am?",
        reply: "Booked for 11 am. Meet at the east gate.",
        flat: "Flat B", day: "Saturday", time: "11:00 am", gate: "East gate"
      }
    },

    /* ---------------- SALONS AND GYMS ---------------- */
    {
      id: "chair-booking", sign: "Chair", industry: "salons", name: "Chair Booking",
      color: "silver", icon: "calendar", price: null, days: null,
      aliases: ["salon", "hairdresser", "waitlist", "cancellation", "appointment", "stylist"],
      problem: "A last-minute cancellation leaves a chair empty",
      line: "Offers a cancelled appointment to someone waiting.",
      before: "A client cancels at lunchtime. Your stylist loses an hour while the front desk is busy.",
      after: "The next person waiting gets an offer for a service that fits. The bot checks the opening again before it books.",
      need: "Your live salon diary, service lengths, stylist availability and a waiting list of clients who asked for alerts",
      get: "The new booking in your diary and a confirmation for the client",
      beats: ["A client cancels the 4 pm slot", "The next client accepts the opening", "The stylist’s diary updates"],
      scene: "salonday",
      demo: {
        date: "Tuesday, 12 Jan", chair: 2,
        old: "Haircut", service: "Wash & trim",
        offer: "A 4 pm slot just opened. Want it?", reply: "Yes please, a wash and trim."
      }
    },
    {
      id: "membership-renewal", sign: "Pass", industry: "salons", name: "Membership Renewal",
      color: "red", icon: "repeat", price: null, days: null,
      aliases: ["gym", "fitness", "member", "payment", "expiry", "subscription"],
      problem: "My team chases gym renewals by hand",
      line: "Extends a gym pass once payment clears.",
      before: "Members pay, then wait for someone at the desk to update their pass.",
      after: "A member gets your payment link on request. The expiry date changes once your payment provider confirms the renewal.",
      need: "Your membership records, renewal terms, payment links and access to payment confirmations",
      get: "An updated pass for the member and the new expiry date in your records",
      beats: ["A member asks for one more month", "They get a payment link", "Payment extends the pass to February"],
      scene: "gympass",
      demo: {
        number: "0486", expires: "31 Jan 2027", renewed: "28 Feb 2027",
        request: "Can I renew for one more month?", link: "Pay for February"
      }
    },
    {
      id: "come-back-offer", sign: "Return", industry: "salons", name: "Come Back Offer",
      color: "flame", icon: "tag", price: null, days: null,
      aliases: ["salon", "return", "offer", "discount", "haircut", "repeat visit"],
      problem: "Clients forget to book their next trim",
      line: "Sends a timed offer to clients who asked for one.",
      before: "Tracking who is due for a trim means paging through old appointments.",
      after: "Six weeks after a haircut, a client who opted in gets your offer and a booking link. Anyone who opted out or already booked is skipped.",
      need: "Your visit history, current bookings, offer rules, booking link, WhatsApp access and marketing opt-ins",
      get: "One offer per eligible client and a record of who received it",
      beats: ["Six weeks pass since a haircut", "The client opted in to offers", "They get the offer and a booking link"],
      scene: "salonvisit",
      demo: {
        last: "2 Nov", service: "Haircut", interval: "6 weeks ago",
        visit: "14–19 Dec", price: 600, discount: 20
      }
    },

    /* ---------------- COACHING AND TUITION ---------------- */
    {
      id: "admission-enquiry", sign: "Apply", industry: "coaching", name: "Admission Enquiry",
      color: "red", icon: "list", price: null, days: null,
      problem: "Course enquiries get lost in WhatsApp",
      line: "Fills an enquiry form with the class, subject and best time to call.",
      before: "Someone has to find the right chat before calling a parent back.",
      after: "Your team opens the form and knows what the parent wants and when to call.",
      need: "Your courses, batch timings, enquiry form and a place to save callback requests",
      get: "One form for each enquiry, ready for the admissions team",
      beats: ["A parent asks for weekend maths", "The class and batch go on the form", "The team gets a callback time"],
      scene: "tuitionForm",
      demo: { ask: "Do you teach Class 10 maths on weekends?", callback: "Please call me at 6 pm.", grade: "10", subject: "Maths", batch: "Weekend", time: "6 pm" }
    },
    {
      id: "trial-class", sign: "Trial", industry: "coaching", name: "Trial Class",
      color: "flame", icon: "calendar", price: null, days: null,
      problem: "Trial seats fill up while you’re teaching",
      line: "Offers a trial class and saves a seat when the parent confirms.",
      before: "Two families ask for the last seat at the same time.",
      after: "The trial timetable updates as soon as a seat is taken.",
      need: "Your trial timetable, class sizes and access to a shared booking register",
      get: "A confirmed trial booking and an updated count for the teacher",
      beats: ["One seat is free on Wednesday", "The parent accepts the 5 pm trial", "Seat eight fills and the class closes"],
      scene: "tuitionTrial",
      demo: { offer: "One seat left for Wednesday’s 5 pm maths trial. Want it?", reply: "Yes, please book it.", day: "Wed", time: "5 pm", seats: 8 }
    },
    {
      id: "fee-reminder", sign: "Fees", industry: "coaching", name: "Fee Reminder",
      color: "silver", icon: "cash", price: null, days: null,
      problem: "You spend evenings checking who has paid",
      line: "Reminds parents when fees are due and sends a receipt after payment.",
      before: "You check the register by hand before sending each reminder.",
      after: "Once your payment system confirms the money has come in, reminders stop.",
      need: "Your fee register, due dates, permission to message parents and payment confirmations from your payment system",
      get: "Reminders for unpaid fees and receipts for confirmed payments",
      beats: ["A parent gets a fee reminder", "The payment system confirms the amount", "The receipt goes out and reminders stop"],
      scene: "tuitionFee",
      demo: { month: "June", amount: 2500, due: "5 June", receipt: "084" }
    }
  ],

  icons: {
    book: '<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3"/>',
    ruler: '<path d="M2 16 16 2l6 6L8 22zM6 12l2 2m2-6 2 2m2-6 2 2"/>',
    outfit: '<path d="M8 3a4 4 0 0 0 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5z"/>',
    phone: '<path d="M5 3h4l2 5-2.500 1.500a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2C10.500 21 3 13.500 3 5a2 2 0 012-2z"/>',
    star: '<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.300L12 17l-5.600 3.200 1.200-6.300L3 9.600l6.300-.8z"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="1"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.1M18 12h.1"/>',
    bell: '<path d="M6 17v-6a6 6 0 0112 0v6l2 2H4zM10 22h4"/>',
    pin: '<path d="M12 22s7-7 7-12a7 7 0 10-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.500"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
    cart: '<path d="M2 4h3l3 11h10l3-8H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
    video: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10.5 9v6l4.5-3z"/>',
    chart: '<path d="M3 21h18"/><path d="M6 21v-7M12 21V4M18 21V10"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    tag: '<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1.5"/>',
    calendar: '<path d="M3 5h18v16H3zM3 10h18M8 2v5M16 2v5"/><path d="M9 15l2 2 4-4"/>',
    search: '<circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5 5"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-5 3-7 7-7s7 2 7 7M16 4.5a4 4 0 010 7M18.500 14.500c2.500 1 3.500 3 3.500 6.500"/>',
    box: '<path d="M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
    scale: '<path d="M12 3v18M7 21h10M4 7h16M4 7l-2 7h5zM20 7l-3 7h5z"/>',
    bowl: '<path d="M2 11h20c0 5-3 9-7 9H9c-4 0-7-4-7-9zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
    headset: '<path d="M4 14v-2a8 8 0 0116 0v2"/><path d="M4 13h4v7H4zM16 13h4v7h-4zM18 20c0 2-2 2-5 2"/>',
    question: '<circle cx="12" cy="12" r="9.500"/><path d="M9 9.500c0-4 6-4 6-.5 0 2.500-3 2.500-3 5M12 17.500v.1"/>',
    home: '<path d="M3 11l9-8 9 8v10H3z"/><path d="M9 21v-7h6v7"/>',
    repeat: '<path d="M4 11V9a3 3 0 013-3h13M17 2l3.500 4L17 10M20 13v2a3 3 0 01-3 3H4M7 22l-3.500-4L7 14"/>',
    ticks: '<path d="M2 12.500l4.500 4.500L15 8M11.500 15.500l1.500 1.500L21.500 8"/>',
    check: '<path d="M4 12.500l5 5L20 6.500"/>',
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    replay: '<path d="M4 4v6h6"/><path d="M4.500 10a8.500 8.500 0 11-1 5"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    close: '<path d="M5 5l14 14M19 5L5 19"/>',
    sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2 2M17.400 17.400l2 2M4.600 19.400l2-2M17.400 6.600l2-2"/>',
    moon: '<path d="M20 14.500A8.500 8.500 0 119.500 4a7 7 0 0010.500 10.500z"/>'
  }
};

// Apply visibility once so the picker, search, order and Ezu share the same catalogue.
window.EZD.products = window.EZD.products.filter((product) => !product.hidden);

window.EZD.faq = () => [
  [
    "Do I need to know anything about AI or computers?",
    "No. If you can use WhatsApp, you can use this. We set everything up and train you before handing it over."
  ],
  [
    "Do I get it immediately after ordering?",
    "No. A team first talks to you, agrees exactly what will be built, then builds and tests it for your business. You get the delivery time before work starts."
  ],
  [
    "How much does it cost?",
    "It depends on the product and any special changes. We agree the price with you before work starts. You pay 50% to start and 50% on delivery."
  ],
  [
    "Will the AI do things without asking me?",
    "It follows the rules you give it, such as your lowest price or your delivery area. When something falls outside those rules, it passes the matter to a person."
  ],
  [
    "Can I order more than one product?",
    "Yes. Add as many as you like to one order. Many of them work well together, for example Product Photography with Marketplace Listing."
  ],
  [
    "Can it be changed to suit my business?",
    "Yes. Every product is fitted to your details. Bigger special requirements cost extra, and we tell you first."
  ],
  [
    "Who builds the products?",
    "EzyDhandha runs the store and looks after your order. Zariva AI is the technology company that builds, connects and tests the products."
  ],
  [
    "My industry is not on the list. Can you still help?",
    "Send us a message about your problem. We are opening new industries one by one, and what owners ask for helps us choose."
  ]
];
