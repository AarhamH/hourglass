import { isGetSelectorsMessage, isGetStatusesMessage } from "../lib/messages";
import { loadSelectors } from "../lib/selectors/load";
import { getStatuses } from "../lib/status/cache";

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    if (isGetSelectorsMessage(message)) {
      void loadSelectors().then(sendResponse);
      return true;
    }
    if (!isGetStatusesMessage(message)) return undefined;
    void getStatuses(message.adIds).then(sendResponse);
    return true;
  });
});
