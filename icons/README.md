# Grok Summarizer

A browser extension that uses the Groq API to generate AI-powered summaries of selected text.

## Features

- Select text on any webpage and generate a concise summary
- View summaries in a clean, modern interface
- Open summaries in a dedicated tab for better reading
- Save history of generated summaries
- Customizable settings

## Setup

1. Install the extension
2. Add your Groq API key in the extension settings
3. Select text on any webpage, right-click, and choose "Summarize with Groq"

## Notification Sound

For the notification sound to work, you need to add an MP3 file:

1. Create a folder named `sounds` in the extension directory
2. Add an MP3 file named `notification.mp3` to the `sounds` folder
3. You can use any short notification sound of your choice

## Model Parameters

This extension uses the following Groq API parameters:
- Model: meta-llama/llama-4-scout-17b-16e-instruct
- Temperature: 1
- Max Completion Tokens: 8192
- Top P: 1

## License

MIT License
