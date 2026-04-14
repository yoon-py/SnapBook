import { isRemoteAssetUrl, type Book, type Idea, type ReaderPage } from "@shortbook/content";

function PreviewMedia({
  src,
  alt,
  tone
}: {
  src?: string;
  alt: string;
  tone: string;
}) {
  if (src && isRemoteAssetUrl(src)) {
    return <img alt={alt} className="previewMedia" src={src} />;
  }

  return <div className="previewMedia previewMediaFallback" style={{ background: tone }} />;
}

export function PhoneBookPreview({
  book,
  highlightIdeaSlug
}: {
  book: Book;
  highlightIdeaSlug?: string;
}) {
  const hasRemoteCover = isRemoteAssetUrl(book.coverImage);
  const isNovelBook = (book.contentMode ?? "insight") === "novel";

  return (
    <div className="phoneFrame" style={{ background: book.theme.shell }}>
      <div className="phoneInner">
        <div
          className="previewCover"
        >
          <div
            className="previewCoverFrame"
            style={{
              background: hasRemoteCover ? "#f3ead4" : book.theme.accent
            }}
          >
            {hasRemoteCover ? (
              <img alt={book.title} className="previewCoverImage" src={book.coverImage} />
            ) : (
              <>
                <div className="previewCoverSpine" />
                <div
                  className="previewCoverGlow"
                  style={{ background: book.theme.glow }}
                />
                <div className="previewCoverOverlay" />
                <div className="previewCoverBody">
                  <span className="previewPill">{book.category}</span>
                  <h3>{book.title}</h3>
                  <span className="previewAuthor">{book.author}</span>
                </div>
              </>
            )}
          </div>

          <div className="previewCoverMeta">
            <span
              className="previewPill previewPillSolid"
              style={{ background: book.theme.accent }}
            >
              {book.category}
            </span>
            <h3>{book.title}</h3>
            {book.subtitle ? <p>{book.subtitle}</p> : null}
            <span className="previewMetaAuthor">{book.author}</span>
          </div>
        </div>

        <div className="previewSection">
          <span className="eyebrow">DETAIL</span>
          <h4>{book.title}</h4>
          <p>{book.description}</p>
        </div>

        <div className="previewList">
          {book.ideas.map((idea) => (
            <div
              key={idea.id}
              className={`previewListItem ${
                idea.slug === highlightIdeaSlug ? "isActive" : ""
              }`}
            >
              <div className="previewListMeta">
                <PreviewMedia
                  alt={idea.title}
                  src={idea.thumbnail}
                  tone={`linear-gradient(135deg, ${book.theme.glow}, ${book.theme.accent})`}
                />
                <div>
                  <strong>{idea.title}</strong>
                  <span>
                    {isNovelBook ? `${idea.pages.length} pages` : `${idea.durationMin} min`}
                  </span>
                </div>
              </div>
              <span className="previewListArrow">›</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PhoneReaderPreview({
  book,
  idea,
  currentPage
}: {
  book: Book;
  idea: Idea;
  currentPage: ReaderPage;
}) {
  return (
    <div className="phoneFrame" style={{ background: book.theme.shell }}>
      <div className="phoneInner">
        <div className="readerTopBar">
          <div>
            <span className="eyebrow">현재 아이디어</span>
            <h4>{idea.title}</h4>
          </div>
          <div className="readerSegments">
            {idea.pages.map((page) => (
              <span
                key={page.id}
                className={`readerSegment ${
                  page.id === currentPage.id ? "isCurrent" : ""
                }`}
                style={{
                  backgroundColor:
                    page.id === currentPage.id
                      ? book.theme.accent
                      : "rgba(88,63,43,0.12)"
                }}
              />
            ))}
          </div>
        </div>

        <div className="readerPageCard">
          {currentPage.kicker ? (
            <span className="previewPageKicker" style={{ color: book.theme.accent }}>
              {currentPage.kicker}
            </span>
          ) : null}
          {currentPage.title ? <h3>{currentPage.title}</h3> : null}
          {currentPage.body ? <p>{currentPage.body}</p> : null}

          {currentPage.type === "storyWithImage" && currentPage.image ? (
            <PreviewMedia
              alt={currentPage.title ?? idea.title}
              src={currentPage.image}
              tone={`linear-gradient(135deg, ${book.theme.glow}, ${book.theme.surface})`}
            />
          ) : null}

          {currentPage.type === "recap" ? (
            <ul className="previewBullets">
              {currentPage.bullets?.map((bullet) => <li key={bullet}>{bullet}</li>)}
            </ul>
          ) : null}

          {currentPage.type === "quizQuestion" ? (
            <div className="previewChoices">
              {currentPage.choices?.map((choice) => (
                <div key={choice} className="previewChoice">
                  {choice}
                </div>
              ))}
            </div>
          ) : null}

          {currentPage.type === "quizFeedback" && currentPage.explanation ? (
            <div className="previewAnswer">{currentPage.explanation}</div>
          ) : null}

          {currentPage.type === "completion" ? (
            <div className="previewAnswer">
              다음 아이디어가 열리는 마무리 화면
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
