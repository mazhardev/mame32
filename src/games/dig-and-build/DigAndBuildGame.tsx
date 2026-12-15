import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function DigAndBuildGame() {
  return <CampaignGame gameId="dig-and-build" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
