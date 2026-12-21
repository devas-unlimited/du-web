export const normalizePath = (pathname) => {
  let path = pathname
  try {
    path = decodeURIComponent(pathname)
  } catch {
    // keep raw path when it is not valid URI encoding
  }
  path = path.toLowerCase()
  if (!path.endsWith('/')) path += '/'
  return path
}

export const isExternalUrl = (url) => /^(https?:|mailto:|tel:)/i.test(url)
