import { Text, type Part } from "../text";

const PARTS: Part[] = [
  ["Who these terms are for", "They are for everyone who uses EzyDhandha: buyers who order AI agents and automations for their business, and sellers who sell the agents they make.", "By opening an account or placing an order you agree to them."],
  ["Your account", "You must be 18 or older to open an account. Give us correct details and keep your password to yourself. You are responsible for what happens in your account.", "Tell us at once if you think someone else has used it."],
  ["Orders and quotes", "An order is a request. We answer with a quote that says what is included, the price and the number of days. You can say no, and it costs nothing. Work starts only after you accept the quote and pay the first half."],
  ["Payment", "You pay in two parts: the first half to start, and the second half after you have tried the work and accepted it. Prices are in Indian rupees. Your bank may charge you for changing money from another currency.", "Taxes in your country may be added where the law asks for it."],
  ["Changes and refunds", "You can ask for a change before you accept the quote, and again when the work is ready to try.", "You can ask for a refund on the Payments page. Our team reads every request and answers it there, with a reason."],
  ["What you give us", "To set up an agent we may need files or access to your tools. Send only what you have the right to share. We use it only for your order."],
  ["What an agent can and cannot do", "Agents use artificial intelligence and can make mistakes. Check important answers, prices and messages, and keep a person ready to step in.", "Follow the rules of the services you connect, such as WhatsApp or Instagram."],
  ["Selling as a seller", "You need to be approved before you can sell. We check your identity, your work and each agent before it goes on sale.", "We keep a commission on each sale. The rate and the waiting time before a payout are shown on your agent seller pages, and each order keeps the rate it started with.", "You must own what you sell or have the right to sell it. You are responsible for taxes on your own earnings."],
  ["Stopping an account", "We can pause or close an account that breaks these terms, harms other people or gives false details. We tell you why, and sellers can ask us once to look at an answer again."],
  ["Changes to these terms", "We can change these terms. The date at the top shows the last change. Orders already accepted keep the terms they started with."]
];
export const metadata = { title: "Terms and conditions" };
export default () => <Text title="Terms and conditions" intro="The rules for buying and selling on EzyDhandha, in plain words." parts={PARTS} on="/company/terms" />;
