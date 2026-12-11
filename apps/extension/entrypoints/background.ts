import { isGetStatusesMessage } from "../lib/messages";
import { getStatuses } from "../lib/status/cache";

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    if (!isGetStatusesMessage(message)) return undefined; // hg:get-selectors is wired in a later task
    void getStatuses(message.adIds).then(sendResponse);
    return true;
  });
});
