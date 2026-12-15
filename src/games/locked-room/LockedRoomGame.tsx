import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function LockedRoomGame() {
  return <CampaignGame gameId="locked-room" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
