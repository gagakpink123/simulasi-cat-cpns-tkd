interface SvgQuestionFigureProps {
  svg: string;
  alt: string;
}

export function SvgQuestionFigure({ svg, alt }: SvgQuestionFigureProps) {
  const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

  return (
    <figure
      data-testid="question-svg-figure"
      className="my-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-50 p-3 sm:p-4 flex flex-col items-center shadow-2xs"
    >
      <img
        src={dataUri}
        alt={alt}
        className="w-full max-w-[600px] h-auto select-none"
        loading="eager"
      />
    </figure>
  );
}
