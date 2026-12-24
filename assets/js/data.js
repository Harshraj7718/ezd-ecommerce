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
    { id: "realestate", sign: "Homes", name: "Real estate", open: false }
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
      need: "Your product list, prices and delivery rules",
      get: "An assistant on your WhatsApp that talks, sells and passes orders to you",
      beats: ["A customer asks a question at 11:40 pm", "The AI checks stock and replies", "You wake up to a confirmed order"],
      scene: "chat",
      demo: {
        title: "Your shop", sub: "Replies day and night", clock: [11, 40],
        msgs: [
          ["c", "Hi, do you have this red kurta in size M?"],
          ["a", "Yes, size M is available. It costs ₹899 and arrives in 3 days.", "kurta"],
          ["c", "Can I pay cash on delivery?"],
          ["a", "Yes, you can. Please send your address and I'll book the order."],
          ["c", "Flat 12, Andheri West, Mumbai"],
          ["a", "Order confirmed. 1 red kurta, size M, ₹899, cash on delivery."]
        ],
        acts: [[1900, "Understood the question"], [2700, "Checked stock: 14 left"], [6000, "Checked the payment rule"], [10200, "Saved the order"]]
      }
    },
    {
      id: "product-photo", sign: "Photo", industry: "ecommerce", name: "Product Photography",
      color: "silver", icon: "camera", price: null, days: null,
      problem: "A photoshoot costs too much for every new product",
      line: "Turns one phone photo into clean, ready-to-post product pictures.",
      before: "Book a studio, a model and a photographer for every new design.",
      after: "Click one photo on your phone and get a full set of pictures.",
      need: "One clear phone photo of each product",
      get: "Studio, festive, outdoor and close-up pictures",
      beats: ["You click one photo on your phone", "The AI builds new backgrounds and light", "You get a full set of product pictures"],
      scene: "photo", demo: {}
    },
    {
      id: "cart-recovery", sign: "Cart", industry: "ecommerce", name: "Cart Recovery",
      color: "amber", icon: "cart", price: null, days: null,
      problem: "People add to cart, then leave without paying",
      line: "Reminds customers about their cart and helps them finish the order.",
      before: "The customer leaves. You never find out why.",
      after: "A polite reminder goes out and any doubt gets answered.",
      need: "Access to your store's cart details and offer rules",
      get: "Automatic follow-ups on the carts people left behind",
      beats: ["A customer leaves without paying", "The AI sends a friendly reminder", "The customer comes back and pays"],
      scene: "chat",
      demo: {
        title: "Your shop", sub: "Cart reminder",
        msgs: [
          ["n", "Riya left 1 item in the cart"],
          ["a", "Hi Riya, your white sneakers are still in your cart. Any question before you order?", "shoe"],
          ["c", "Will size 6 fit me? I wear 37"],
          ["a", "Yes, 37 is size 6. If it doesn't fit, exchange is free for 7 days."],
          ["c", "Ok great, ordering now"],
          ["n", "Payment received: ₹1,499"]
        ],
        acts: [[1400, "Noticed the empty checkout"], [2200, "Waited, then sent one reminder"], [6000, "Checked the size chart"], [9600, "Marked the cart as recovered"]]
      }
    },
    {
      id: "ugc-ads", sign: "Video", industry: "ecommerce", name: "UGC Ad Generator",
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
      id: "sales-analytics", sign: "Sales", industry: "ecommerce", name: "Sales & Analytics",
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
        a: "Your best seller, the red kurta in M, was out of stock from 2 pm.",
        todo: "Restock 40 pieces before Saturday"
      }
    },
    {
      id: "competitor-ads", sign: "Rivals", industry: "ecommerce", name: "Competitor Ad Intelligence",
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
    {
      id: "buyer-offers", sign: "Offers", industry: "ecommerce", name: "Buyer Offer Management",
      color: "flame", icon: "tag", price: null, days: null,
      problem: "Bargaining with every buyer eats my day",
      line: "Handles price offers for you and never goes below your limit.",
      before: "The same bargaining, message after message, all day.",
      after: "The AI replies to offers inside the limits you set.",
      need: "Your lowest price and discount rules",
      get: "Offers answered, deals closed, and nothing sold below your limit",
      beats: ["A buyer asks for a lower price", "The AI checks the limit you set", "The deal closes at a price you like"],
      scene: "chat",
      demo: {
        title: "Your shop", sub: "Offer desk",
        msgs: [
          ["c", "Can you give 2 bags for ₹2,000?"],
          ["a", "For 2 bags the best I can do is ₹2,200, with free delivery.", "bag"],
          ["c", "Make it ₹2,150?"],
          ["a", "₹2,200 is our best price for two. I can ship today if you confirm."],
          ["c", "Ok, done"],
          ["n", "Deal closed at ₹2,200"]
        ],
        acts: [[1900, "Read the offer: ₹2,000"], [2700, "Checked your limit: ₹2,200"], [6000, "Stayed inside the limit"], [9600, "Closed the deal"]]
      }
    },
    {
      id: "social-media", sign: "Social", industry: "ecommerce", name: "Social Media Marketing",
      color: "silver", icon: "calendar", price: null, days: null,
      problem: "I never get time to post on social media",
      line: "Plans, writes and schedules your posts. You just approve.",
      before: "Post once, get busy, then go silent for three weeks.",
      after: "A full week is ready in one go and waits for your yes.",
      need: "Your brand details and product photos",
      get: "A weekly plan with captions and pictures",
      beats: ["You share your products and style", "The AI fills your week with posts", "You approve and they go out on time"],
      scene: "calendar",
      demo: { posts: [["Mon", "New arrival", "red"], ["Tue", "Styling tip", "amber"], ["Wed", "Review", "silver"], ["Thu", "Behind the scenes", "flame"], ["Fri", "Weekend offer", "red"], ["Sat", "Reel", "amber"]] }
    },
    {
      id: "seo-audit", sign: "Search", industry: "ecommerce", name: "SEO Audit",
      color: "flame", icon: "search", price: null, days: null,
      problem: "My website doesn't show up on Google",
      line: "Checks your website and lists what to fix, in order.",
      before: "You know something is wrong, but not what.",
      after: "A clear list, starting with the fixes that matter most.",
      need: "Your website address",
      get: "A score, a list of problems and how to fix each one",
      beats: ["You give us your website address", "The AI checks every page", "You get a fix list, biggest first"],
      scene: "audit",
      demo: { score: 58, rows: [["12 pages have no title", "Fix first"], ["Pictures load slowly", "Fix first"], ["8 links are broken", "Fix next"], ["Mobile view is good", "All good"]] }
    },
    {
      id: "lead-generation", sign: "Leads", industry: "ecommerce", name: "Lead Generation",
      color: "silver", icon: "users", price: null, days: null,
      problem: "I need more people to sell to",
      line: "Finds likely buyers and sorts them so you call the best ones first.",
      before: "Buy a random list and call everyone on it.",
      after: "Start your day with a short list of good matches.",
      need: "Who your ideal customer is",
      get: "A sorted list of leads with the reason each one fits",
      beats: ["You describe your ideal customer", "The AI finds and scores matches", "You call the best leads first"],
      scene: "board",
      demo: {
        title: "Boutiques that may buy wholesale",
        rows: [
          ["users", "Boutique in Pune", "Sells cotton kurtas", "Checking", "Strong match"],
          ["users", "Store in Jaipur", "Wants new suppliers", "Checking", "Strong match"],
          ["users", "Shop in Nagpur", "Sells footwear only", "Checking", "Not a match"],
          ["users", "Boutique in Indore", "Two branches", "Checking", "Good match"]
        ],
        note: "3 good leads are ready. Start with Pune."
      }
    },
    {
      id: "order-management", sign: "Orders", industry: "ecommerce", name: "Order Management",
      color: "red", icon: "box", price: null, days: null,
      problem: "Orders from different places get mixed up",
      line: "Brings all orders into one list and updates customers by itself.",
      before: "Orders in WhatsApp, the website and a notebook.",
      after: "One list. Everyone knows what to pack today.",
      need: "The places you receive orders from",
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
        note: "Order 1043 needs you. The customer has been asked for the address."
      }
    },
    {
      id: "marketplace-listing", sign: "Listing", industry: "ecommerce", name: "Marketplace Listing",
      color: "amber", icon: "list", price: null, days: null,
      problem: "Listing products one by one takes forever",
      line: "Writes the title, points and details for your online listings.",
      before: "Type the same details again for every marketplace.",
      after: "Give a photo and a few words. The listing writes itself.",
      need: "A photo and basic product details",
      get: "Complete listings ready to check and upload",
      beats: ["You give a photo and a few words", "The AI writes the full listing", "You check it and upload"],
      scene: "listing",
      demo: {
        input: "red cotton kurta, M to XXL",
        title: "Women's Red Printed Cotton Kurta, Regular Fit, 3/4 Sleeve",
        points: ["Soft, breathable cotton for daily wear", "Sizes M, L, XL and XXL", "Machine washable"]
      }
    },
    {
      id: "price-monitoring", sign: "Prices", industry: "ecommerce", name: "Supplier & Price Monitoring",
      color: "red", icon: "scale", price: null, days: null,
      problem: "Supplier prices change and I find out late",
      line: "Tracks supplier prices and tells you when one goes up or down.",
      before: "You notice the new price after placing the order.",
      after: "You get an alert the day it changes.",
      need: "Your supplier list and the items you buy",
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
      id: "cod-check", sign: "Cash", industry: "ecommerce", name: "COD Confirmation",
      color: "silver", icon: "cash", price: null, days: null,
      problem: "Cash on delivery parcels keep coming back",
      line: "Asks buyers to confirm cash on delivery orders before you ship.",
      before: "You pay to send the parcel, then pay again to bring it back.",
      after: "You see which buyers confirmed, asked for changes or haven’t replied.",
      need: "Access to edit new orders, your pricing and COD rules, and WhatsApp consent at checkout",
      get: "A list of COD orders confirmed by the customer",
      beats: ["A cash on delivery order comes in", "The AI checks the order and address", "You pack only what is confirmed"],
      scene: "chat",
      demo: {
        title: "Your shop", sub: "Order check", clock: [5, 20],
        msgs: [
          ["n", "New cash order: 2 red handbags, ₹2,200"],
          ["a", "Hi Kavya, please check your order: 2 bags, ₹2,200, cash on delivery to Kothrud, Pune. Shall we send it?", "bag"],
          ["c", "Only 1 please. And it is flat 304"],
          ["a", "Changed to 1 bag, ₹1,100, to flat 304, Kothrud, Pune. Shall we send it?"],
          ["c", "Yes send"],
          ["n", "Confirmed by customer: 1 bag, ₹1,100"]
        ],
        acts: [[900, "Saw the new cash order"], [3694, "Asked before packing"], [8423, "Fixed the order and address"], [11677, "Marked it confirmed"]]
      }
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
      scene: "chat",
      demo: {
        title: "Your shop", sub: "Returns and exchange", clock: [1, 5],
        msgs: [
          ["c", "The kurta is too tight, I need L"],
          ["a", "Delivered 3 days ago, so you’re within the 7-day exchange period. L is in stock. Is the tag still on?", "kurta"],
          ["c", "Yes it is"],
          ["a", "Pickup can be tomorrow, 10 am to 1 pm, from the same address. Is that ok?"],
          ["c", "Ok"],
          ["n", "Exchange booked: M to L, pickup tomorrow"]
        ],
        acts: [[900, "Found the order"], [3616, "Checked the 7-day rule and stock"], [8033, "Found a pickup time"], [11209, "Booked the pickup"]]
      }
    },

    /* ---------------- RESTAURANTS ---------------- */
    {
      id: "order-taking", industry: "restaurant", name: "Order-taking Agent",
      color: "red", icon: "bowl", price: null, days: null,
      problem: "We miss orders when the kitchen is busy",
      line: "Takes food orders on chat and sends them to your kitchen.",
      before: "The phone rings, nobody is free and the order is lost.",
      after: "Every order is taken, repeated back and sent to the kitchen.",
      need: "Your menu, prices and delivery area",
      get: "An agent that takes and confirms orders",
      beats: ["A hungry customer sends a message", "The AI takes the order from your menu", "The kitchen gets a clear ticket"],
      scene: "chat",
      demo: {
        title: "Your restaurant", sub: "Taking orders",
        msgs: [
          ["c", "2 paneer tikka and 4 butter naan please"],
          ["a", "Got it. Would you like the paneer mild, medium or spicy?"],
          ["c", "Medium. Deliver to Sector 21"],
          ["a", "That's in our area. Total ₹720, about 40 minutes. Shall I confirm?"],
          ["c", "Yes"],
          ["n", "Ticket sent to the kitchen"]
        ],
        acts: [[1900, "Matched items to the menu"], [5600, "Checked the delivery area"], [6400, "Added up the bill"], [9600, "Sent the kitchen ticket"]]
      }
    },
    {
      id: "restaurant-support", industry: "restaurant", name: "Customer Support Agent",
      color: "amber", icon: "headset", price: null, days: null,
      problem: "The same questions come in all day long",
      line: "Answers questions about your menu, opening hours and house rules.",
      before: "Staff leave the counter to answer the same five questions.",
      after: "Common questions are answered. Special ones come to you.",
      need: "Your menu, timings, house rules and a staff contact for special requests",
      get: "Quick answers for guests and fewer calls for staff",
      beats: ["A guest asks a question", "The AI answers from your details", "Your team steps in only when needed"],
      scene: "chat",
      demo: {
        title: "Your restaurant", sub: "Guest support",
        msgs: [
          ["c", "Are you open on Sunday? Do you have Jain food?"],
          ["a", "Yes, 12 pm to 11 pm on Sunday. We have 9 Jain dishes."],
          ["c", "Can we bring our own birthday cake?"],
          ["a", "Yes, you can bring your own cake."],
          ["c", "Could you keep it chilled until 8 pm?"],
          ["a", "I'll check that with the manager and message you."]
        ],
        acts: [[3798, "Checked timings and menu"], [8392, "Checked the cake policy"], [9971, "Noted the special request"], [12752, "Asked the manager"]]
      }
    },
    {
      id: "review-request", industry: "restaurant", name: "Review Request",
      color: "amber", icon: "star", price: null, days: null,
      problem: "Happy guests leave and never write a review",
      line: "Invites guests who opt in at billing to leave a Google review.",
      before: "Guests say it was great, then forget.",
      after: "Guests who said yes to messages get one polite note with your link.",
      need: "Paid bills with WhatsApp consent, your Google review link and access to incoming reviews",
      get: "One invitation per opted-in guest and draft replies for your approval",
      beats: ["A guest pays the bill", "The AI says thank you and sends your link", "You review the draft reply"],
      scene: "chat",
      demo: {
        title: "Your restaurant", sub: "Thank you message", clock: [9, 35],
        msgs: [
          ["n", "Bill paid: table 6, Rohan"],
          ["a", "Hi Rohan, thank you for eating with us tonight. How was it? You can leave a Google review here: <u>your review link</u>"],
          ["c", "Biryani was too good, will do"],
          ["a", "Thank you, Rohan. The kitchen will love hearing that."],
          ["n", "New Google review from Rohan about the biryani"],
          ["n", "Draft reply for approval: “Thanks, Rohan! Glad you enjoyed the biryani.”"]
        ],
        acts: [[900, "Saw the paid bill"], [3525, "Sent one message with your link"], [10041, "Saw the new review"], [11789, "Wrote a reply for you"]]
      }
    },
    {
      id: "catering-quote", industry: "restaurant", name: "Catering Quote",
      color: "flame", icon: "bowl", price: null, days: null,
      problem: "I lose party orders while I am serving",
      line: "Works out a party order from your rates and brings it to you.",
      before: "A big enquiry waits till after lunch. By then they have booked elsewhere.",
      after: "Guests get an estimate and you check availability before confirming.",
      need: "Your package rates, minimum order and delivery rules",
      get: "Party enquiries with the price worked out, ready for you to approve",
      beats: ["A big enquiry comes in at lunch time", "The AI works out the price from your rates", "You check the date and delivery charge"],
      scene: "chat",
      demo: {
        title: "Your restaurant", sub: "Party orders", clock: [1, 10],
        msgs: [
          ["c", "Need lunch for 80 people, 12 of them Jain"],
          ["a", "80 lunches at ₹250 each total ₹20,000 plus delivery. Where and when should we deliver?"],
          ["c", "5 January by 1 pm. Office 302, Lake Plaza, Andheri East."],
          ["a", "I’ll check with the kitchen and get back to you with the delivery charge."],
          ["n", "Please approve 68 regular + 12 Jain, 5 Jan, 1 pm, Office 302, Lake Plaza, Andheri East. ₹20,000 plus delivery."]
        ],
        acts: [[900, "Read the order"], [3733, "Worked out the price"], [8761, "Noted the date and address"], [10761, "Sent it to you to approve"]]
      }
    },
    {
      id: "table-booking", industry: "restaurant", name: "Table Booking",
      color: "silver", icon: "calendar", price: null, days: null,
      problem: "We lose table bookings when the phone is busy",
      line: "Books tables on chat and offers another time when you are full.",
      before: "The phone is busy at 8 pm, so the group goes somewhere else.",
      after: "Guests get a table or the next best time in seconds.",
      need: "A live booking diary your team and the AI can update, plus table sizes, timings and rules",
      get: "A booking list your team can open any time",
      beats: ["A guest asks for a table", "The AI offers the times that are free", "The table is booked with a note"],
      scene: "chat",
      demo: {
        title: "Your restaurant", sub: "Table booking", clock: [6, 12],
        msgs: [
          ["c", "Table for 6 on Sunday, 8 pm?"],
          ["a", "Sunday 8 pm is full for 6. I have 7:15 pm or 9:00 pm. Which one suits you?"],
          ["c", "7:15. It is a birthday"],
          ["a", "Lovely. What name should I put it under?"],
          ["c", "Farah"],
          ["n", "Booked: Farah, table for 6, Sunday 7:15 pm, birthday"]
        ],
        acts: [[900, "Opened Sunday's tables"], [3564, "Found two free times"], [8150, "Added the birthday note"], [11035, "Booked the table"]]
      }
    },

    /* ---------------- CLINICS ---------------- */
    {
      id: "appointments", industry: "clinic", name: "Appointment Management",
      color: "flame", icon: "calendar", price: null, days: null,
      problem: "The front desk spends all day booking and moving slots",
      line: "Books, moves and reminds patients about appointments.",
      before: "Calls on hold, double bookings and empty slots.",
      after: "Patients choose a free slot and get a reminder.",
      need: "A shared appointment diary the AI can update, doctor timings, slot lengths and permission to send reminders",
      get: "A booking assistant and a clean daily schedule",
      beats: ["A patient asks for an appointment", "The AI offers free slots only", "The booking and reminder are done"],
      scene: "chat",
      demo: {
        title: "Your clinic", sub: "Appointments",
        msgs: [
          ["c", "I need to see the dentist tomorrow"],
          ["a", "Free slots tomorrow: 10:30 am, 1:00 pm or 5:30 pm. Which one suits you?"],
          ["c", "5:30 pm"],
          ["a", "Booked for 5:30 pm. I'll remind you two hours before."],
          ["n", "Reminder set for 3:30 pm"]
        ],
        acts: [[1900, "Opened the doctor's calendar"], [2700, "Found 3 free slots"], [6000, "Booked 5:30 pm"], [8400, "Set a reminder"]]
      }
    },
    {
      id: "patient-enquiry", industry: "clinic", name: "Patient Enquiry System",
      color: "red", icon: "question", price: null, days: null,
      problem: "Patients call to ask about fees, timing and reports",
      line: "Answers everyday questions and passes medical ones to your staff.",
      before: "Reception answers the same calls again and again.",
      after: "Everyday questions are handled. Medical questions go to a person.",
      need: "Your services, fees and timings",
      get: "An enquiry assistant that knows when to call a human",
      beats: ["A patient asks about the clinic", "The AI answers from your details", "Medical questions go to your staff"],
      scene: "chat",
      demo: {
        title: "Your clinic", sub: "Patient enquiries",
        msgs: [
          ["c", "What is the consultation fee?"],
          ["a", "The consultation fee is ₹500. We are open 9 am to 8 pm, Monday to Saturday."],
          ["c", "Should I stop my medicine before the test?"],
          ["a", "That needs a doctor's answer. I've asked our staff to call you."],
          ["n", "Passed to clinic staff"]
        ],
        acts: [[1900, "Found the fee and timings"], [5400, "Spotted a medical question"], [6200, "Did not guess an answer"], [8400, "Asked staff to call back"]]
      }
    },
    {
      id: "missed-call", industry: "clinic", name: "Missed Call",
      color: "red", icon: "phone", price: null, days: null,
      problem: "The phone rings while the front desk is busy",
      line: "Offers appointment times on WhatsApp to callers who press 1 after a missed call.",
      before: "The call rings out and the patient tries another clinic.",
      after: "The patient gets a message right away and picks a time.",
      need: "A “press 1 for WhatsApp” option on your line and a live appointment diary the AI and reception can update",
      get: "Confirmed appointments in the same diary your front desk uses",
      beats: ["Nobody picks up, so the patient presses 1", "The AI sends a message right away", "The slot is booked and your desk knows"],
      scene: "chat",
      demo: {
        title: "Your clinic", sub: "Missed call helper", clock: [4, 10],
        msgs: [
          ["n", "Missed call. The caller pressed 1 for a WhatsApp reply."],
          ["a", "Hi, sorry we missed your call at the clinic. How can we help?"],
          ["c", "This is Anita. Can I see the dentist today?"],
          ["a", "Yes. The dentist is free at 5:15 pm or 6:40 pm today. Which one suits you?"],
          ["c", "5:15"],
          ["a", "Booked for 5:15 pm today. See you soon, Anita."],
          ["n", "In the front desk diary: Anita, dentist, 5:15 pm"]
        ],
        acts: [[900, "Saw the missed call"], [8717, "Checked today's free slots"], [13069, "Booked 5:15 pm"], [14817, "Updated the front desk diary"]]
      }
    },
    {
      id: "waiting-list", industry: "clinic", name: "Waiting List",
      color: "silver", icon: "users", price: null, days: null,
      problem: "Cancelled slots stay empty while patients wait",
      line: "Offers a cancelled slot to the next patient who asked for one.",
      before: "Someone cancels, and nobody has time to call the others.",
      after: "The next patient hears first and your desk makes the change.",
      need: "Live cancellations and a waiting list of patients who asked for WhatsApp alerts",
      get: "Fewer empty slots, with your front desk in control",
      beats: ["A patient asks for an earlier slot", "A slot opens and the AI asks them", "Your front desk confirms the change"],
      scene: "chat",
      demo: {
        title: "Your clinic", sub: "Waiting list", clock: [12, 20],
        msgs: [
          ["c", "Can you message me here if anything opens before my Friday appointment?"],
          ["a", "Your Friday 11 am booking is safe. I will message you if an earlier slot opens."],
          ["n", "Cancelled: today, 4:00 pm"],
          ["a", "A 4:00 pm slot opened today. Shall I ask the front desk to hold it for you?"],
          ["c", "Yes please!"],
          ["n", "Requested 4 pm today. Friday stays booked until reception confirms."]
        ],
        acts: [[4050, "Kept the Friday booking"], [6050, "Saw a cancelled slot"], [8675, "Asked the next in line"], [11968, "Sent it to your front desk"]]
      }
    },
    {
      id: "checkup-reminder", industry: "clinic", name: "Checkup Reminder",
      color: "amber", icon: "bell", price: null, days: null,
      problem: "Patients forget to come back for the next visit",
      line: "Reminds patients when the next visit is due and books it.",
      before: "The next date is on a slip of paper that gets lost.",
      after: "Patients hear from you on the right day and pick a slot.",
      need: "Visit due dates set by your clinic, WhatsApp consent and a shared diary the AI can update",
      get: "Fewer lost follow-up visits and a fuller week",
      beats: ["A visit is due", "The AI sends one friendly reminder", "The next visit is booked"],
      scene: "chat",
      demo: {
        title: "Your clinic", sub: "Visit reminder", clock: [6, 5],
        msgs: [
          ["n", "Cleaning due: Mr. Iyer"],
          ["a", "Hello Mr Iyer, your next cleaning is due. Would you like an appointment?"],
          ["c", "Yes, any Saturday"],
          ["a", "This Saturday has 11:00 am or 12:30 pm free. Which one suits you?"],
          ["c", "11"],
          ["n", "Booked: Mr. Iyer, Saturday 11:00 am"]
        ],
        acts: [[900, "Found the visits that are due"], [3486, "Sent one reminder"], [8007, "Checked Saturday's free slots"], [11178, "Booked 11:00 am"]]
      }
    },

    /* ---------------- REAL ESTATE ---------------- */
    {
      id: "lead-qualification", industry: "realestate", name: "Lead Qualification",
      color: "amber", icon: "home", price: null, days: null,
      problem: "Too many enquiries, very few serious buyers",
      line: "Asks the right questions and tells you who is ready to buy.",
      before: "Your team calls everyone, and most were only looking.",
      after: "Serious buyers come first, with their needs already noted.",
      need: "Your projects and the questions you ask buyers",
      get: "Sorted leads with budget, area and timing",
      beats: ["Someone enquires about a flat", "The AI asks budget, area and timing", "You call the serious buyers first"],
      scene: "chat",
      demo: {
        title: "Your agency", sub: "New enquiry",
        msgs: [
          ["c", "I'm looking for a 2-bedroom flat"],
          ["a", "Happy to help. Which area, and what budget do you have in mind?"],
          ["c", "Thane, up to 90 lakh"],
          ["a", "When do you plan to buy, and is a home loan approved?"],
          ["c", "Next month. Loan is approved"],
          ["n", "Serious buyer, sent to your sales team"]
        ],
        acts: [[1900, "Started the conversation"], [5200, "Noted area and budget"], [9200, "Noted timing and loan"], [9900, "Marked as a serious buyer"]]
      }
    },
    {
      id: "follow-up", industry: "realestate", name: "Follow-up Automation",
      color: "silver", icon: "repeat", price: null, days: null,
      problem: "We forget to follow up and lose the deal",
      line: "Follows up with each lead on time until they reply.",
      before: "Good leads go cold because everyone is busy.",
      after: "Each lead gets the right message on the right day.",
      need: "Your lead list and message style",
      get: "Automatic follow-ups, and an alert when someone replies",
      beats: ["A lead goes quiet", "The AI follows up on the right day", "You get an alert when they reply"],
      scene: "board",
      demo: {
        title: "Follow-ups for this week",
        rows: [
          ["home", "Mr. Shah", "Visited on Sunday", "Waiting", "Message sent"],
          ["home", "Neha", "Asked for price list", "Waiting", "Replied"],
          ["home", "Imran", "Quiet for 5 days", "Waiting", "Message sent"],
          ["home", "Mrs. Rao", "Wants a second visit", "Waiting", "Visit booked"]
        ],
        note: "Neha replied. Call today while the interest is fresh."
      }
    },
    {
      id: "flat-shortlist", industry: "realestate", name: "Flat Shortlist",
      color: "flame", icon: "pin", price: null, days: null,
      problem: "I waste Sundays showing flats over budget",
      line: "Checks the full price and the must-haves before anyone travels.",
      before: "A long drive, a nice flat, and then the budget comes up.",
      after: "Buyers only see flats that fit what they told you.",
      need: "Your flat list with full prices and parking, kept up to date",
      get: "Visits only for flats that fit, with the buyer’s needs noted",
      beats: ["A buyer says what they want", "The AI compares it with your flat list", "Your agent gets a buyer who fits"],
      scene: "chat",
      demo: {
        title: "Your agency", sub: "Flat search", clock: [7, 30],
        msgs: [
          ["c", "2BHK in Thane under 90 lakh, with parking"],
          ["a", "Flat B in Thane is ₹88 lakh including parking. Shall I check when you can visit?"],
          ["c", "Yes please"],
          ["a", "I will ask our agent Vikram and message you here."],
          ["n", "Viewing request sent to Vikram for Flat B, ₹88 lakh including parking"]
        ],
        acts: [[900, "Noted area, budget and parking"], [3733, "Left out flat A at ₹92 lakh"], [8163, "Noted the viewing request"], [9950, "Told your agent"]]
      }
    },
    {
      id: "rent-reminder", industry: "realestate", name: "Rent Reminder",
      color: "silver", icon: "bell", price: null, days: null,
      problem: "Asking for rent every month is awkward",
      line: "Reminds tenants when rent is due and sends you requests for more time.",
      before: "You call, they say tomorrow, and you call again.",
      after: "Tenants get a polite reminder. You only step in when needed.",
      need: "Rent amounts and due dates by flat, your payment link and tenants’ WhatsApp consent",
      get: "Rent reminders and a record of any dates you approve",
      beats: ["Rent is due tomorrow", "The AI sends one polite reminder", "You decide whether to extend the date"],
      scene: "chat",
      demo: {
        title: "Your agency", sub: "Rent reminder", clock: [7, 15],
        msgs: [
          ["n", "Rent due tomorrow: flat 1204, ₹28,000"],
          ["a", "Hi Arjun, the rent of ₹28,000 for Flat 1204 is due tomorrow. You can pay here: <u>your payment link</u>"],
          ["c", "Salary comes on the 3rd, can I pay then?"],
          ["a", "I will ask the owner and message you."],
          ["n", "You said yes to the 3rd"],
          ["a", "The owner is fine with the 3rd. I will remind you that morning."],
          ["n", "New date saved: the 3rd"]
        ],
        acts: [[900, "Found rent that is due"], [3681, "Sent one reminder"], [8501, "Asked you first"], [14700, "Saved the new date"]]
      }
    }
  ],

  icons: {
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
