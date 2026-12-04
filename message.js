import { api } from 'sdk';

export default async function (message) {
  if (message.text?.startsWith('/start')) {
    await api.sendMessage({
      chat_id: message.chat.id,
      text: 'به Smart Route AI خوش آمدید. برای اجرای برنامه، Mini App را از دکمه برنامه باز کنید.'
    });
  }
}
