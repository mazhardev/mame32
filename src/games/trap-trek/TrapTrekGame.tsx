import { CampaignGame } from '../_shared/platform/CampaignGame';
import { START_POINTS, describe, makeSpec } from './spec';

export default function TrapTrekGame() {
  return <CampaignGame gameId="trap-trek" makeSpec={makeSpec} starts={START_POINTS} describe={describe} />;
}
