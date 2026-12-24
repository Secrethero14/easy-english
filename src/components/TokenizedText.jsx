import React, { useMemo } from 'react';
import { tokenizeLine } from '../utils/tokenizeLine';

export default function TokenizedText({
  text,
  phrases = [],
  selectedKey,
  onSelectToken,
  micFeedback = null,
}) {
  const tokens = useMemo(() => tokenizeLine(text, phrases), [text, phrases]);

  return (
    <>
      {tokens.map((tok) => {
        if (tok.kind === 'space') {
          return <React.Fragment key={tok.id}>{tok.text}</React.Fragment>;
        }

        if (tok.kind === 'phrase') {
          const isSelected = selectedKey === tok.key;
          return (
            <span
              key={tok.id}
              role="button"
              tabIndex={0}
              className={`phrase-token ${isSelected ? 'selected' : ''}`}
              title={`${tok.phraseType}: ক্লিক করে অর্থ দেখুন`}
              onClick={() =>
                onSelectToken({
                  key: tok.key,
                  display: tok.text,
                  isPhrase: true,
                  phraseType: tok.phraseType,
                })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectToken({
                    key: tok.key,
                    display: tok.text,
                    isPhrase: true,
                    phraseType: tok.phraseType,
                  });
                }
              }}
            >
              {tok.text}
            </span>
          );
        }

        const isSelected = selectedKey === tok.cleanWord;
        const matchStatus = micFeedback?.[tok.cleanWord];
        const matchClass =
          matchStatus === 'ok'
            ? 'word-match-ok'
            : matchStatus === 'near'
            ? 'word-match-near'
            : matchStatus === 'miss'
            ? 'word-match-miss'
            : '';

        return (
          <span
            key={tok.id}
            role="button"
            tabIndex={0}
            className={`word-token ${isSelected ? 'selected' : ''} ${matchClass}`}
            onClick={() =>
              onSelectToken({
                key: tok.cleanWord,
                display: tok.text,
                isPhrase: false,
              })
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectToken({
                  key: tok.cleanWord,
                  display: tok.text,
                  isPhrase: false,
                });
              }
            }}
          >
            {tok.text}
          </span>
        );
      })}
    </>
  );
}
