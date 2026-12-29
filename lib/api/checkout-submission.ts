// A lost response is not evidence that checkout failed. Read the canonical
// reservation before allowing another submission; never retry the POST blindly.
export async function submitCheckoutWithRecovery<T>(options: {
  create: () => Promise<T>;
  recover: () => Promise<T | null>;
  uncertain: (error: unknown) => boolean;
}): Promise<{ state: 'ready'; checkout: T } | { state: 'retry' } | { state: 'unknown' }> {
  try {
    return { state: 'ready', checkout: await options.create() };
  } catch (error) {
    if (!options.uncertain(error)) throw error;
    try {
      const checkout = await options.recover();
      return checkout ? { state: 'ready', checkout } : { state: 'retry' };
    } catch {
      return { state: 'unknown' };
    }
  }
}
