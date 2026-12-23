import { useEffect } from 'react'
import { SITE_NAME } from '../config'

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : `${SITE_NAME}: know exactly what to study today`
  }, [title])
}
