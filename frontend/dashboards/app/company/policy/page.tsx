import { Text, type Part } from "../text";

const PARTS: Part[] = [
  ["What we keep about buyers", "Your name, email address, country, gender, age, business name, social media and website links, your orders, payments, files, questions and messages."],
  ["What we keep about sellers", "Your name, email address, country, gender, age, identity paper and its number, bank details, portfolio, agents, sales and payouts."],
  ["Why we keep it", "To run your account, deliver your order, pay sellers, answer questions and prevent fraud. We do not sell your details.", "We ask for your country, gender and age to know who uses EzyDhandha and that everyone is 18 or older. You can choose not to say your gender. Only you and our super admins see your gender and age.", "We fill in your country from the time zone of your device or the network you use, and you can change it. We do not keep your exact place."],
  ["Who can see it", "Only the people on our team who need it for their work. Buyers see a seller's public name, never their identity paper or bank details. A seller sees the name of a business only after it has paid.", "Companies that host the website and its database store the data for us. Razorpay handles online payments. You type your card or bank details on its page, and we never see them."],
  ["How we protect it", "Files and identity papers are in private storage. Team accounts need a second check with a code sent by email, and important actions are written to a log that cannot be changed."],
  ["Cookies", "We use a cookie to keep you signed in and one to remember whether you came to buy or to sell. Your browser also remembers your cart and your colour theme.", "We count how many browsers visit the website each day. Your browser remembers the date of its last visit for this. We keep only the total, nothing about you."],
  ["Seeing, correcting or deleting your details", "You can change most details in your account. For anything else, or to close your account, write to us. We may have to keep payment and tax records for as long as the law asks."],
  ["What we do not allow in the shop", "Agents that write fake reviews, copy someone's name or photos, make false claims, or hide that they are an AI when a person asks.", "Every agent needs an off switch and a safe way to fail, and may read only the data it needs."],
  ["Reporting a problem", "If an agent or a person on EzyDhandha breaks this policy, tell us. We look at every report."]
];
export const metadata = { title: "Company policy" };
export default () => <Text title="Company policy" intro="How we handle your details and what we allow on EzyDhandha." parts={PARTS} on="/company/policy" />;
