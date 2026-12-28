import type { SongProject } from './content-repository';

export type MixInstructionPlan = {
  main: SongProject;
  background: SongProject;
  cutTrack: 'main' | 'background';
  cutMode: 'halfway' | 'natural_end';
};

function normalized(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function resolveMixInstruction(instruction: string, songs: SongProject[]): MixInstructionPlan {
  const text = normalized(instruction);
  if (!text) throw new Error('Write how the tracks should fit together first.');

  const mentions = songs
    .map(song => ({ song, title: normalized(song.title) }))
    .filter(item => item.title.length >= 2 && text.includes(item.title))
    .sort((a, b) => text.indexOf(a.title) - text.indexOf(b.title));

  const unique = mentions.filter((item, index) => mentions.findIndex(other => other.song.id === item.song.id) === index);
  if (unique.length !== 2) {
    throw new Error('Name exactly two uploaded tracks in your mix instruction so I know which files to use.');
  }

  const backgroundIndex = text.indexOf('background');
  if (backgroundIndex < 0) {
    throw new Error('Tell me which named track is the background, for example “Universe is a Big Fan is background to Mermaid Engine.”');
  }

  const preceding = unique.find(item => {
    const end = text.indexOf(item.title) + item.title.length;
    return end <= backgroundIndex && backgroundIndex - end <= 48;
  });
  const following = unique.find(item => {
    const start = text.indexOf(item.title);
    return start >= backgroundIndex && start - backgroundIndex <= 48;
  });

  let background = preceding;
  if (!background) {
    const usesBackgroundAsSubject = /\bbackground\s+(?:track\s+)?(?:is|will be)\b/.test(text);
    if (usesBackgroundAsSubject) background = following;
  }
  if (!background) {
    throw new Error('I found both track names but could not tell which one should be the background. Say “X is background to Y.”');
  }

  const main = unique.find(item => item.song.id !== background.song.id);
  if (!main) throw new Error('Choose two different tracks for the mix.');
  const cutVerb = /\b(cut|cuts|stop|stops|drop out|drops out|end|ends)\b/;
  const cutAtHalfway = /\b(halfway|half way|half|50 percent|50)\b/.test(text) && cutVerb.test(text);
  const naturalEnd = /\b(let|allow|play|run)\b.{0,30}\b(finish|end naturally|to the end|full length)\b/.test(text)
    || /\b(natural end|full length)\b/.test(text);
  if (!cutAtHalfway && !naturalEnd) {
    throw new Error('Say which track ends, and whether it cuts halfway or finishes naturally.');
  }

  const cutIndex = cutAtHalfway ? text.search(cutVerb) : text.search(/\b(finish|end naturally|to the end|full length)\b/);
  const cutMention = unique
    .map(item => {
      const firstMeaningfulWord = item.title.split(' ').find(word => !['a', 'an', 'and', 'is', 'of', 'the'].includes(word));
      const aliases = [...new Set([item.title, firstMeaningfulWord].filter((value): value is string => Boolean(value)))];
      const index = Math.max(...aliases.map(alias => text.lastIndexOf(alias, cutIndex)));
      return { item, index };
    })
    .filter(item => item.index >= 0)
    .sort((a, b) => b.index - a.index)[0]?.item;
  if (!cutMention) throw new Error('Say which named track should cut or finish.');
  return {
    main: main.song,
    background: background.song,
    cutTrack: cutMention.song.id === main.song.id ? 'main' : 'background',
    cutMode: cutAtHalfway ? 'halfway' : 'natural_end',
  };
}
