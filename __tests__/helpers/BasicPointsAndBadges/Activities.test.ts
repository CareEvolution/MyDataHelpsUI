import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import MyDataHelps from "@careevolution/mydatahelps-js";
import { BasicPointsForBadgesState, persistPointsAndBadgesState } from "../../../src/helpers/BasicPointsAndBadges/Activities";
import { mockParticipantInfo } from "../../fixtures/participantInfo";

jest.mock("@careevolution/mydatahelps-js", () => ({
    __esModule: true,
    default: {
        persistParticipantInfo: jest.fn()
    }
}));

describe("persistPointsAndBadgesState", () => {
    const state: BasicPointsForBadgesState = {
        badges: [100],
        activityStates: {
            dailyData: { pointsAwarded: 100 }
        }
    };

    const persistParticipantInfo = jest.mocked(MyDataHelps.persistParticipantInfo);

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("Should persist the updated state when the SDK call succeeds.", async () => {
        persistParticipantInfo.mockResolvedValue(mockParticipantInfo);

        await expect(persistPointsAndBadgesState("pointsAndBadges", state)).resolves.toBeUndefined();

        expect(persistParticipantInfo).toHaveBeenCalledWith({}, {
            pointsAndBadges: JSON.stringify(state)
        });
    });

    it("Should resolve and pass the updated state to the SDK when persistence fails.", async () => {
        persistParticipantInfo.mockRejectedValue(new Error("Write failed"));

        await expect(persistPointsAndBadgesState("pointsAndBadges", state)).resolves.toBeUndefined();

        expect(persistParticipantInfo).toHaveBeenCalledWith({}, {
            pointsAndBadges: JSON.stringify(state)
        });
    });
});
