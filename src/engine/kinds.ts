/** What a clause can do to the person who signs. Each group has one colour. */
export type Group = 'money' | 'rights' | 'control';

export interface Kind {
  group: Group;
  title: string;
  /** What it means in plain words. */
  means: string;
  /** A question to ask before signing. */
  ask: string;
}

export const GROUPS: Record<Group, string> = {
  money: 'Can cost you money',
  rights: 'Takes away a right',
  control: 'Lets them decide',
};

/** The first eight are found by the trained model, the others by written rules. */
export const KINDS = {
  'limited-liability': {
    group: 'rights',
    title: 'They limit what they owe you',
    means: 'If something goes wrong, they may pay little or nothing, even for losses they caused.',
    ask: 'What will you still pay for if the fault is yours?',
  },
  'ended-by-them': {
    group: 'control',
    title: 'They can end it',
    means: 'They can suspend or close the agreement, sometimes without a reason or warning.',
    ask: 'How much notice will I get, and what happens to money I have already paid?',
  },
  'changed-by-them': {
    group: 'control',
    title: 'They can change the terms',
    means: 'What you agree to today may not be what applies later.',
    ask: 'Will you tell me before a change, and can I leave for free if I disagree?',
  },
  'content-removed': {
    group: 'control',
    title: 'They can remove what you post',
    means: 'They decide what stays up, and may not have to explain why.',
    ask: 'Can I get a copy of my content, and can I object?',
  },
  'agree-by-using': {
    group: 'rights',
    title: 'Using it counts as agreeing',
    means: 'You can be bound without signing anything, just by visiting or carrying on.',
    ask: 'Where can I see which version I agreed to, and when?',
  },
  'their-law': {
    group: 'rights',
    title: 'The law of another place applies',
    means: 'Your rights may be those of another state or country, not your own.',
    ask: 'Do the consumer laws of my own country still protect me?',
  },
  'their-court': {
    group: 'rights',
    title: 'Disputes go to a court they chose',
    means: 'You may have to travel, or hire someone far away, to make a claim.',
    ask: 'Can I bring a claim where I live?',
  },
  arbitration: {
    group: 'rights',
    title: 'Disputes go to private arbitration',
    means: 'A private decision replaces a judge, usually with little chance to appeal.',
    ask: 'Can I opt out, who pays, and can I still use a small claims court?',
  },
  'renews-itself': {
    group: 'money',
    title: 'It renews by itself',
    means: 'It carries on, and usually charges you again, unless you cancel in time.',
    ask: 'What is the last day to cancel, and will you remind me?',
  },
  'late-fee': {
    group: 'money',
    title: 'Paying late costs extra',
    means: 'A missed date adds a charge or interest to what you owe.',
    ask: 'How many days late before this applies, and is there a maximum?',
  },
  'no-refund': {
    group: 'money',
    title: 'No money back',
    means: 'You may not get this payment back, even if you stop early.',
    ask: 'Is there any case in which I get a refund?',
  },
  'price-rise': {
    group: 'money',
    title: 'The price can go up',
    means: 'They can charge more later for the same thing.',
    ask: 'How often, by how much, and can I leave if it rises?',
  },
  'exit-fee': {
    group: 'money',
    title: 'Leaving early costs money',
    means: 'You may owe a fee, or all the remaining payments, if you stop.',
    ask: 'Exactly how much would I pay if I left after three months?',
  },
  'deposit-kept': {
    group: 'money',
    title: 'They can keep your deposit',
    means: 'Some or all of your deposit may not come back.',
    ask: 'Will I get a written list of deductions with receipts?',
  },
  'no-class-action': {
    group: 'rights',
    title: 'No joining others in court',
    means: 'You give up a jury, or the chance to share one case with others in your position.',
    ask: 'Can this be removed, or can I opt out in writing?',
  },
  'you-cover-costs': {
    group: 'money',
    title: 'You pay if they are sued',
    means: '“Indemnify” means you cover their losses and legal costs in some situations.',
    ask: 'Can this be limited to things I did on purpose or carelessly?',
  },
  'data-shared': {
    group: 'rights',
    title: 'Your data can go to others',
    means: 'Information about you may be passed to other companies.',
    ask: 'Who receives it, for what, and how do I say no?',
  },
  'content-licence': {
    group: 'rights',
    title: 'They can use what you create',
    means: 'You still own it, but they can use it without paying you, perhaps for ever.',
    ask: 'Does this end when I delete it or leave?',
  },
  'no-competing': {
    group: 'rights',
    title: 'Limits on working elsewhere',
    means: 'You may not be able to work for, or start, a similar business.',
    ask: 'How long, how far away, and which companies exactly?',
  },
  'work-is-theirs': {
    group: 'rights',
    title: 'What you make belongs to them',
    means: 'Ideas and work pass to them, sometimes even those made in your own time.',
    ask: 'Can we list my own projects as an exception?',
  },
  'no-criticism': {
    group: 'rights',
    title: 'You may not criticise them',
    means: 'An honest bad review could count as breaking the agreement.',
    ask: 'Can true statements be excluded?',
  },
  'rights-waived': {
    group: 'rights',
    title: 'You give up a right',
    means: '“Waive” or “release” means you cannot rely on that right or claim later.',
    ask: 'Which right is this, and what would I lose in practice?',
  },
  'entry-at-will': {
    group: 'control',
    title: 'They can come in',
    means: 'Someone may enter your home without agreeing a time with you.',
    ask: 'Can we write in at least 24 hours of notice, except in an emergency?',
  },
  'repairs-on-you': {
    group: 'money',
    title: 'Repairs are your cost',
    means: 'You may have to pay for things that break, even through normal use.',
    ask: 'Can normal wear and faults that existed before be excluded?',
  },
  'pay-back-training': {
    group: 'money',
    title: 'You may have to pay money back',
    means: 'If you leave, they can ask for money they spent on you.',
    ask: 'How much is it, and does it shrink every month I stay?',
  },
  'unpaid-hours': {
    group: 'money',
    title: 'Extra hours without extra pay',
    means: 'You can be asked to work more for the same money.',
    ask: 'What is a normal week, and is there a limit?',
  },
} as const satisfies Record<string, Kind>;

export type KindId = keyof typeof KINDS;
