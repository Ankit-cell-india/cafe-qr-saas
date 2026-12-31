import { GoogleGenAI } from '@google/genai';
import type { CampaignTriggerType } from './types';

export interface GenerateOfferInput {
  cafeName: string;
  triggerType: CampaignTriggerType;
  offerTitle: string;
  discountPercent: number;
  toneNotes?: string;
  festivalName?: string;
}

export interface GenerateOfferResult {
  message: string;
  source: 'gemini' | 'fallback';
  model: string;
}

function buildFallbackMessage(input: GenerateOfferInput): string {
  const { cafeName, triggerType, discountPercent, festivalName } = input;

  if (triggerType === 'BIRTHDAY') {
    return `Hey {name}! Wishing you a very happy birthday in advance from all of us at ${cafeName}. Drop by this week with your gang and enjoy ${discountPercent}% off on your table — cake and chai are better celebrated together. Just show this message at the counter!`;
  }

  if (triggerType === 'WINBACK') {
    return `Hey {name}, it's been a little while since we saw you at ${cafeName}! Your favourite corner misses you. Swing by this week for a fresh brew and take ${discountPercent}% off your order — just flash this message while billing.`;
  }

  const occasion = festivalName?.trim() || 'this festive season';
  return `Hey {name}! Warm wishes for ${occasion} from everyone at ${cafeName}. Celebrate over great food and freshly brewed cups with ${discountPercent}% off your next visit. Show this message at the counter anytime this week!`;
}

export async function generateOfferMessage(
  input: GenerateOfferInput
): Promise<GenerateOfferResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';

  if (!apiKey) {
    return {
      message: buildFallbackMessage(input),
      source: 'fallback',
      model: 'template-fallback',
    };
  }

  const triggerContext: Record<CampaignTriggerType, string> = {
    BIRTHDAY: 'an upcoming birthday celebration treat (valid this week)',
    WINBACK: 'a friendly check-in for a regular guest who has not visited in over 30 days',
    FESTIVAL: `a festive greeting for ${input.festivalName?.trim() || 'the upcoming festival'}`,
  };

  const prompt = [
    `You write short WhatsApp messages for "${input.cafeName}", a warm neighbourhood cafe in India.`,
    `Goal: Write ONE message for ${triggerContext[input.triggerType]}.`,
    `Offer to include: ${input.discountPercent}% off ("${input.offerTitle}").`,
    input.toneNotes?.trim() ? `Cafe tone notes: ${input.toneNotes.trim()}` : '',
    'Rules:',
    '- Address the guest literally using the placeholder {name} once at the start (e.g., "Hey {name}!").',
    '- Keep it under 280 characters, casual, genuine, and warm Indian-cafe style.',
    '- No spammy sales clichés (no "HURRY!", "LIMITED TIME OFFER", "ACT NOW", or excessive emojis — max 1 emoji or none).',
    '- End with a simple redemption cue like showing the message at the counter.',
    '- Output ONLY the final message text, with no quotes or markdown.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });

    const text = response.text?.trim().replace(/^["']|["']$/g, '');
    if (!text) {
      return {
        message: buildFallbackMessage(input),
        source: 'fallback',
        model: 'template-fallback',
      };
    }

    return {
      message: text,
      source: 'gemini',
      model,
    };
  } catch (err) {
    console.warn('[gemini] Falling back to template message:', err);
    return {
      message: buildFallbackMessage(input),
      source: 'fallback',
      model: 'template-fallback',
    };
  }
}
