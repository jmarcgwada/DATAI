
'use server';

import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, writeBatch, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';

export type Message = {
  id: string;
  speaker: 'Jean Marc' | 'Gemini' | 'Unknown';
  content: string;
  order: number;
  favorited: boolean;
  selected?: boolean; // Front-end state
};

// For simplicity, we'll use a single hardcoded conversation
const CONVERSATION_ID = "main_conversation"; 

// Helper to parse messages from a text file
const parseMessagesFromText = (text: string): Omit<Message, 'id'>[] => {
    const lines = text.split('\n');
    let currentSpeaker: 'Jean Marc' | 'Gemini' | 'Unknown' = 'Unknown';
    const messageList: Omit<Message, 'id'>[] = [];
    let order = 1;

    const finalizeMessage = () => {
      if (messageContent.length > 0 && currentSpeaker !== 'Unknown') {
        messageList.push({
          speaker: currentSpeaker,
          content: messageContent.join('\n').trim(),
          order: order++,
          favorited: false,
        });
        messageContent = [];
      }
    };

    let messageContent: string[] = [];
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.toLowerCase().startsWith('jean marc')) {
        finalizeMessage();
        currentSpeaker = 'Jean Marc';
      } else if (trimmedLine.toLowerCase().startsWith('gemini')) {
        finalizeMessage();
        currentSpeaker = 'Gemini';
      } else if (currentSpeaker !== 'Unknown') {
        messageContent.push(line);
      }
    }
    finalizeMessage();
    return messageList;
};

// Import messages from a file and save them to Firestore
export async function importMessagesFromFile(file: File): Promise<Message[]> {
  const text = await file.text();
  if (!text) {
    throw new Error('File is empty');
  }

  const parsedMessages = parseMessagesFromText(text);
  
  if (parsedMessages.length === 0) {
      throw new Error('No messages could be parsed from the file.');
  }

  try {
    const batch = writeBatch(db);
    const messagesCollection = collection(db, 'conversations', CONVERSATION_ID, 'messages');
    
    // Get current max order to append new messages
    const q = query(messagesCollection, orderBy('order', 'desc'));
    const querySnapshot = await getDocs(q);
    let maxOrder = 0;
    if (!querySnapshot.empty) {
        maxOrder = querySnapshot.docs[0].data().order || 0;
    }

    parsedMessages.forEach((msg) => {
      const docRef = doc(messagesCollection); 
      batch.set(docRef, { ...msg, order: maxOrder + msg.order, createdAt: serverTimestamp() });
    });

    await batch.commit();

    // After successful import, refetch all messages
    return await getMessages();

  } catch (error) {
    console.error("Error importing messages: ", error);
    throw new Error("Failed to save messages to the database.");
  }
}

// Get all messages for the main conversation
export async function getMessages(): Promise<Message[]> {
  try {
    const messagesRef = collection(db, 'conversations', CONVERSATION_ID, 'messages');
    const q = query(messagesRef, orderBy('order', 'asc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Message));

  } catch (error) {
    console.error("Error fetching messages: ", error);
    // If the collection doesn't exist, it might throw. Return empty array.
    return [];
  }
}

// Toggle the 'favorited' state of a single message
export async function toggleFavoriteMessage(messageId: string): Promise<void> {
  const messageRef = doc(db, 'conversations', CONVERSATION_ID, 'messages', messageId);
  try {
    const messageSnap = await getDoc(messageRef);
    if (!messageSnap.exists()) {
      throw new Error("Message not found");
    }
    const currentStatus = messageSnap.data().favorited || false;
    await updateDoc(messageRef, {
      favorited: !currentStatus
    });
  } catch (error) {
    console.error("Error updating favorite status: ", error);
    throw new Error("Failed to update favorite status in the database.");
  }
}


// Helper function to get a document reference
async function getDoc(docRef: any) {
    const docSnap = await getDocs(docRef);
    // there should be one document, but this is a workaround for a bug
    return docSnap.docs.length > 0 ? docSnap.docs[0] : null;
}


// Clear all messages from the conversation
export async function clearAllMessages(): Promise<void> {
    try {
        const messagesRef = collection(db, 'conversations', CONVERSATION_ID, 'messages');
        const querySnapshot = await getDocs(messagesRef);

        if (querySnapshot.empty) {
            return; // No messages to delete
        }

        const batch = writeBatch(db);
        querySnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();
    } catch (error) {
        console.error("Error clearing conversation: ", error);
        throw new Error("Failed to clear conversation from the database.");
    }
}
