
import React, { useState, useRef, useEffect } from 'react';
import { getGeminiResponse } from '../services/geminiService';
import { ChatMessageAuthor } from '../types';
import type { ChatMessage } from '../types';
import Card from './common/Card';
import Input from './common/Input';
import Button from './common/Button';
import { useAuth } from '../contexts/AuthContext';

const Chatbot: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSend = async () => {
    if (input.trim() === '' || isLoading || !user) return;

    const userMessage: ChatMessage = { author: ChatMessageAuthor.USER, text: input };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const responseText = await getGeminiResponse(currentInput, user);
      const assistantMessage: ChatMessage = { author: ChatMessageAuthor.ASSISTANT, text: responseText };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: ChatMessage = { author: ChatMessageAuthor.ASSISTANT, text: "I'm having trouble connecting right now. Please try again later." };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };
  
  useEffect(() => {
    setMessages([{
        author: ChatMessageAuthor.ASSISTANT,
        text: "Hello! I'm your AI Financial Assistant. How can I help you today? You can ask me about your balance, spending, budgets, and more."
    }])
  }, []);

  return (
    <div className="h-full flex flex-col">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-6">AI Financial Assistant</h2>
      <Card className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto pr-4 space-y-4 mb-4">
          {messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.author === ChatMessageAuthor.USER ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${msg.author === ChatMessageAuthor.USER ? 'bg-indigo-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'}`}>
                <p className="whitespace-pre-wrap">{msg.text}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
               <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                </div>
               </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <div className="flex items-center border-t border-gray-200 dark:border-gray-700 pt-4">
          <Input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask a financial question..."
            className="flex-1"
            disabled={isLoading}
          />
          <Button onClick={handleSend} isLoading={isLoading} className="ml-2" disabled={isLoading}>
            Send
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default Chatbot;