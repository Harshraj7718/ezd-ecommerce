import { saveShopAgent } from "../../actions";
import { adminPage } from "../../parts";
import { AgentFields } from "../../../builder/client";
import { Form } from "../../../forms";

export const metadata = { title: "Add an agent" };
export default () => adminPage("shop", () => <><a className="back" href="/shop">Back to the shop</a><h1>Add an agent</h1><p className="sub">For agents our own team builds. It goes on sale at once and shows under All bots on the website. You can leave the demo link empty.</p>
  <Form action={saveShopAgent} button="Add to the shop" className="form short" keep><AgentFields draft={{}} /></Form></>);
