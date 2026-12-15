import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function PinDropRescueGame() {
  return <CampaignGame gameId="pin-drop-rescue" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
