export function shouldRequestReview(options: {
  firstPublish: boolean;
  reviewPromptedAt: Date | string | null | undefined;
}): boolean {
  return options.firstPublish && !options.reviewPromptedAt;
}
