// server/services/chat/history.ts

import { db } from '../../db';
import { chatConversations, chatMessages } from '@shared/schema';
import { eq, and, desc, sql } from 'drizzle-orm';

interface Message {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  toolCalls?: any;
  toolResults?: any;
  tokensUsed?: number;
  createdAt?: Date;
}

interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  messages?: Message[];
}

export async function createConversation(userId: string, title?: string): Promise<Conversation> {
  const result = await db.insert(chatConversations).values({
    userId,
    title: title || 'Nueva conversación',
    isActive: true
  }).returning();
  
  return mapConversation(result[0]);
}

export async function getConversations(userId: string, limit = 20): Promise<Conversation[]> {
  const result = await db.select()
    .from(chatConversations)
    .where(and(
      eq(chatConversations.userId, userId),
      eq(chatConversations.isActive, true)
    ))
    .orderBy(desc(chatConversations.updatedAt))
    .limit(limit);
  
  return result.map(mapConversation);
}

export async function getConversationWithMessages(conversationId: string, userId: string): Promise<Conversation | null> {
  const convResult = await db.select()
    .from(chatConversations)
    .where(and(
      eq(chatConversations.id, conversationId),
      eq(chatConversations.userId, userId)
    ))
    .limit(1);

  if (convResult.length === 0) return null;

  const messagesResult = await db.select()
    .from(chatMessages)
    .where(eq(chatMessages.conversationId, conversationId))
    .orderBy(chatMessages.createdAt);

  const conversation = mapConversation(convResult[0]);
  conversation.messages = messagesResult.map(mapMessage);

  return conversation;
}

export async function verifyConversationOwnership(conversationId: string, userId: string): Promise<boolean> {
  const result = await db.select({ id: chatConversations.id })
    .from(chatConversations)
    .where(and(
      eq(chatConversations.id, conversationId),
      eq(chatConversations.userId, userId),
      eq(chatConversations.isActive, true)
    ))
    .limit(1);
  
  return result.length > 0;
}

export async function addMessage(
  conversationId: string,
  message: Omit<Message, 'id' | 'createdAt'>,
  userId?: string
): Promise<Message> {
  if (userId) {
    const isOwner = await verifyConversationOwnership(conversationId, userId);
    if (!isOwner) {
      throw new Error('No tienes acceso a esta conversación');
    }
  }

  const result = await db.insert(chatMessages).values({
    conversationId,
    role: message.role,
    content: message.content,
    toolCalls: message.toolCalls ? JSON.stringify(message.toolCalls) : null,
    toolResults: message.toolResults ? JSON.stringify(message.toolResults) : null,
    tokensUsed: message.tokensUsed || null
  }).returning();

  if (message.role === 'user') {
    await db.update(chatConversations)
      .set({
        updatedAt: new Date(),
        title: sql`CASE WHEN title = 'Nueva conversación' THEN LEFT(${message.content}, 50) ELSE title END`
      })
      .where(eq(chatConversations.id, conversationId));
  }

  return mapMessage(result[0]);
}

export async function deleteConversation(conversationId: string, userId: string): Promise<boolean> {
  const result = await db.update(chatConversations)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(
      eq(chatConversations.id, conversationId),
      eq(chatConversations.userId, userId)
    ))
    .returning();
  
  return result.length > 0;
}

export async function getRecentContext(conversationId: string, userId: string, limit = 10): Promise<Message[]> {
  const isOwner = await verifyConversationOwnership(conversationId, userId);
  if (!isOwner) {
    throw new Error('No tienes acceso a esta conversación');
  }

  const result = await db.select({
    role: chatMessages.role,
    content: chatMessages.content
  })
    .from(chatMessages)
    .where(eq(chatMessages.conversationId, conversationId))
    .orderBy(desc(chatMessages.createdAt))
    .limit(limit);

  return result.reverse().map(row => ({
    role: row.role as 'user' | 'assistant' | 'system',
    content: row.content
  }));
}

function mapConversation(row: any): Conversation {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    isActive: row.isActive
  };
}

function mapMessage(row: any): Message {
  return {
    id: row.id,
    role: row.role as 'user' | 'assistant' | 'system',
    content: row.content,
    toolCalls: row.toolCalls ? JSON.parse(row.toolCalls) : undefined,
    toolResults: row.toolResults ? JSON.parse(row.toolResults) : undefined,
    tokensUsed: row.tokensUsed,
    createdAt: row.createdAt
  };
}

export const historyService = {
  createConversation,
  getConversations,
  getConversationWithMessages,
  verifyConversationOwnership,
  addMessage,
  deleteConversation,
  getRecentContext
};
