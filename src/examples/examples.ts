import app from './app.txt?raw';
import gym from './gym.txt?raw';
import job from './job.txt?raw';
import rental from './rental.txt?raw';

export interface Example {
  id: string;
  title: string;
  text: string;
}

/** Made up for this site. The companies do not exist. The first one is open at the start. */
export const EXAMPLES: [Example, ...Example[]] = [
  { id: 'gym', title: 'Gym membership', text: gym },
  { id: 'app', title: 'Photo app', text: app },
  { id: 'rental', title: 'Room to rent', text: rental },
  { id: 'job', title: 'Job offer', text: job },
];
