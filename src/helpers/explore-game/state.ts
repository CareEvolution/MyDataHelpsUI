import MyDataHelps from '@careevolution/mydatahelps-js';

import { z } from 'zod';

export const exploreGameStateSchema = z.object({
    spent: z.number(),
    unlocked: z.array(z.string())
});

export type ExploreGameState = z.infer<typeof exploreGameStateSchema>;

export async function fetchGameState(customFieldName: string | undefined): Promise<ExploreGameState | undefined> {
    const participantInfo = await MyDataHelps.getParticipantInfo();
    const gameStateJson = participantInfo.customFields[customFieldName ?? 'ExploreGameState'];
    return gameStateJson ? exploreGameStateSchema.parse(JSON.parse(gameStateJson)) : undefined;
}