export const PROFILES = {
  CHATGPT_1:
    "./profiles/chatgpt1",

  CHATGPT_2:
    "./profiles/chatgpt2",

  CHATGPT_3:
    "./profiles/chatgpt3",

  CHATGPT_4:
    "./profiles/chatgpt4",

  CHATGPT_5:
    "./profiles/chatgpt5",

  LINKEDIN:
    "./profiles/linkedin"
};

export function getChatGPTProfile(
  account: number
) {
  return `./profiles/chatgpt${account}`;
}