address 0x2 {
    module guestbook {

        use std::vector;

        struct Message has store {
            content: vector<u8>,
        }

        struct Guestbook has store {
            messages: vector<Message>,
        }

        /// Başlangıç fonksiyonu
        public entry fun init(): Guestbook {
            Guestbook {
                messages: vector::empty<Message>(),
            }
        }

        /// Mesaj ekleme
        public entry fun post(guestbook: &mut Guestbook, content: vector<u8>) {
            let message = Message { content };
            vector::push_back(&mut guestbook.messages, message);
        }

        /// Mesajları okuma
        public fun get_messages(guestbook: &Guestbook): vector<vector<u8>> {
            let mut result = vector::empty<vector<u8>>();
            let len = vector::length(&guestbook.messages);
            let mut i = 0;
            while (i < len) {
                let message = vector::borrow(&guestbook.messages, i);
                vector::push_back(&mut result, message.content);
                i = i + 1;
            }
            result
        }
    }
}