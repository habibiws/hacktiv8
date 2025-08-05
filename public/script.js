const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

/**
 * Appends a message to the chat box.
 * @param {string} sender - The sender of the message ('user' or 'bot').
 * @param {string} text - The message content.
 * @returns {HTMLElement} The created message element.
 */
function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  // Scroll to the bottom of the chat box to show the latest message
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg; // Return the element to allow for future modifications (e.g., updating 'thinking' message)
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage('user', userMessage);
  input.value = '';

  // Show a temporary "Thinking..." message and get a reference to it
  const thinkingMessage = appendMessage('bot', 'Gemini is thinking...');

  try {
    // Send the user's message to the backend.
    // NOTE: The endpoint is `/chat` and the response key is `reply`
    // based on your `back-end/index.js` file.
    const response = await fetch('/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    if (!response.ok) {
      // Handle HTTP errors like 404, 500
      throw new Error(`Server responded with status: ${response.status}`);
    }

    const data = await response.json();

    // The backend returns { reply: "..." } for the /chat endpoint
    if (data && data.reply) {
      // Replace the "Thinking..." message with the AI's reply
      thinkingMessage.textContent = data.reply;
    } else {
      // Handle cases where the response is ok but there's no reply
      thinkingMessage.textContent = 'Sorry, no response received.';
    }
  } catch (error) {
    // Handle network errors or errors from the try block
    console.error('Fetch error:', error);
    thinkingMessage.textContent = 'Failed to get response from server.';
  }
});

