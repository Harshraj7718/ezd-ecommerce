import { Text, type Part } from "../text";

const PARTS: Part[] = [
  ["Two halves", "You pay the first half after you accept the quote. Work starts when it arrives.", "You pay the second half after you have tried the agent and accepted the work. The agent goes live after that."],
  ["Where the payment link is", "The link is on the order page and on the Payments page as soon as a half is due. We never ask you to pay before you have accepted a quote."],
  ["How you pay", "The link opens a page of Razorpay, the company that handles our online payments. Razorpay shows the ways you can pay, such as a card, UPI or net banking.", "You type your card or bank details on Razorpay's page. We never see or keep them."],
  ["Currency and fees", "Prices are in Indian rupees. Your bank may charge you for changing money from another currency.", "Taxes in your country may be added where the law asks for it."],
  ["When a payment does not go through", "If the payment fails, nothing is recorded and you can use the link again. If money left your account and the order still says it is due, write to us in the order and do not pay a second time.", "If the same half is ever paid twice, our team is told at once and sends the extra payment back."],
  ["Receipts", "Every payment has a receipt on the Payments page."],
  ["Refunds", "Ask for a refund on the Payments page, next to the payment. Our team reads every request and answers it there, with a reason. While we decide, your order stays as it is.", "Money goes back the way it came. How long it takes to show up depends on your bank."],
  ["Stay safe", "Pay only through the link in your order. Our team never asks for your card number, PIN or one-time code."]
];
export const metadata = { title: "Payment policy" };
export default () => <Text title="Payment policy" intro="How you pay, when you pay and how refunds work." parts={PARTS} on="/company/payments" />;
