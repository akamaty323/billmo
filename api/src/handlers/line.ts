import { Context } from 'hono';
import { Client as LineClient, TextMessage } from '@line/bot-sdk';
import Anthropic from '@anthropic-ai/sdk';
import { Env, Variables, LineWebhookBody, LineWebhookEvent, ApiResponse, ApiError } from '../types';
import { createSupabaseClient } from '../lib/supabase';

export async function handleLineWebhook(c: Context<{ Bindings: Env; Variables: Variables }>) {
  const body = c.get('lineWebhookBody') as LineWebhookBody;

  if (!body || !body.events || body.events.length === 0) {
    return c.json<ApiResponse>({ success: true, data: { message: 'No events to process' } });
  }

  const lineClient = new LineClient({
    channelAccessToken: c.env.LINE_CHANNEL_ACCESS_TOKEN,
  });

  // Process all events
  const results = await Promise.all(
    body.events.map((event) => processLineEvent(event, lineClient, c.env))
  );

  return c.json<ApiResponse>({
    success: true,
    data: {
      processed: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
    },
  });
}

async function processLineEvent(
  event: LineWebhookEvent,
  lineClient: LineClient,
  env: Env
): Promise<{ success: boolean; error?: string }> {
  try {
    // Handle different event types
    switch (event.type) {
      case 'message':
        if (event.message?.type === 'text') {
          await handleTextMessage(event, lineClient, env);
        } else if (event.message?.type === 'image') {
          await handleImageMessage(event, lineClient, env);
        }
        break;

      case 'postback':
        await handlePostback(event, lineClient, env);
        break;

      case 'follow':
        await handleFollow(event, lineClient, env);
        break;

      case 'unfollow':
        await handleUnfollow(event, env);
        break;

      default:
        console.log('Unhandled event type:', event.type);
    }

    return { success: true };
  } catch (error) {
    console.error('Error processing LINE event:', error);
    return { success: false, error: (error as Error).message };
  }
}

async function handleTextMessage(event: LineWebhookEvent, lineClient: LineClient, env: Env) {
  const userId = event.source.userId;
  const text = event.message?.text;
  const replyToken = event.replyToken;

  if (!userId || !text || !replyToken) {
    return;
  }

  // Get or create user
  const supabase = createSupabaseClient(env, true);
  const user = await getOrCreateUser(userId, supabase);

  // Use Claude to process the message
  const anthropic = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

  // Get conversation context
  const context = await getConversationContext(user.id, supabase);

  const response = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `You are a helpful assistant for Billmo, an invoice automation service.
The user said: "${text}"

Previous context: ${context}

Help them with:
- Creating invoices
- Managing clients
- Checking invoice status
- General invoice-related questions

Respond naturally and helpfully. Keep responses concise for LINE messaging.`,
      },
    ],
  });

  const aiResponse = response.content[0].type === 'text' ? response.content[0].text : 'Sorry, I could not process that.';

  // Save conversation
  await saveConversation(user.id, text, aiResponse, supabase);

  // Reply to user
  const replyMessage: TextMessage = {
    type: 'text',
    text: aiResponse,
  };

  await lineClient.replyMessage(replyToken, replyMessage);
}

async function handleImageMessage(event: LineWebhookEvent, lineClient: LineClient, env: Env) {
  const userId = event.source.userId;
  const messageId = event.message?.id;
  const replyToken = event.replyToken;

  if (!userId || !messageId || !replyToken) {
    return;
  }

  // Get or create user
  const supabase = createSupabaseClient(env, true);
  const user = await getOrCreateUser(userId, supabase);

  // Reply to user
  const replyMessage: TextMessage = {
    type: 'text',
    text: '画像を受信しました。請求書の画像解析機能は近日公開予定です。',
  };

  await lineClient.replyMessage(replyToken, replyMessage);
}

async function handlePostback(event: LineWebhookEvent, lineClient: LineClient, env: Env) {
  const userId = event.source.userId;
  const postbackData = event.postback?.data;
  const replyToken = event.replyToken;

  if (!userId || !postbackData || !replyToken) {
    return;
  }

  // Parse postback data
  const data = new URLSearchParams(postbackData);
  const action = data.get('action');

  let responseText = 'アクションを処理しました。';

  switch (action) {
    case 'create_invoice':
      responseText = '請求書を作成します。クライアント名を教えてください。';
      break;
    case 'list_invoices':
      responseText = '請求書一覧を表示します。';
      // TODO: Fetch and display invoices
      break;
    case 'view_invoice':
      const invoiceId = data.get('id');
      responseText = `請求書 ${invoiceId} の詳細を表示します。`;
      // TODO: Fetch and display invoice details
      break;
    default:
      responseText = '不明なアクションです。';
  }

  const replyMessage: TextMessage = {
    type: 'text',
    text: responseText,
  };

  await lineClient.replyMessage(replyToken, replyMessage);
}

async function handleFollow(event: LineWebhookEvent, lineClient: LineClient, env: Env) {
  const userId = event.source.userId;
  const replyToken = event.replyToken;

  if (!userId || !replyToken) {
    return;
  }

  // Create user in database
  const supabase = createSupabaseClient(env, true);
  await getOrCreateUser(userId, supabase);

  // Send welcome message
  const welcomeMessage: TextMessage = {
    type: 'text',
    text: 'Billmoへようこそ！\n\n請求書の作成・管理をサポートします。\n何かお手伝いできることはありますか?',
  };

  await lineClient.replyMessage(replyToken, welcomeMessage);
}

async function handleUnfollow(event: LineWebhookEvent, env: Env) {
  const userId = event.source.userId;

  if (!userId) {
    return;
  }

  // Mark user as inactive (don't delete, keep data)
  const supabase = createSupabaseClient(env, true);
  await supabase.from('users').update({ active: false }).eq('line_user_id', userId);
}

// Helper functions
async function getOrCreateUser(lineUserId: string, supabase: any) {
  // Try to get existing user
  const { data: existingUser } = await supabase
    .from('users')
    .select('*')
    .eq('line_user_id', lineUserId)
    .single();

  if (existingUser) {
    return existingUser;
  }

  // Create new user
  const { data: newUser, error } = await supabase
    .from('users')
    .insert({ line_user_id: lineUserId })
    .select()
    .single();

  if (error) {
    throw new ApiError(500, 'DATABASE_ERROR', 'Failed to create user', error);
  }

  return newUser;
}

async function getConversationContext(userId: string, supabase: any): Promise<string> {
  const { data: messages } = await supabase
    .from('conversations')
    .select('user_message, ai_response')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(5);

  if (!messages || messages.length === 0) {
    return 'No previous conversation';
  }

  return messages
    .reverse()
    .map((m: any) => `User: ${m.user_message}\nAssistant: ${m.ai_response}`)
    .join('\n\n');
}

async function saveConversation(
  userId: string,
  userMessage: string,
  aiResponse: string,
  supabase: any
) {
  await supabase.from('conversations').insert({
    user_id: userId,
    user_message: userMessage,
    ai_response: aiResponse,
  });
}
