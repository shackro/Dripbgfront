import { createContext, useContext } from 'react';

const PageLoadingContext = createContext({
  markPageLoading: () => {},
  markPageReady: () => {},
});

export function usePageLoading() {
  return useContext(PageLoadingContext);
}

export default PageLoadingContext;
