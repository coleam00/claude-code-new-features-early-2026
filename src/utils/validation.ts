export interface ValidationResult {
  valid: boolean
  errors: string[]
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validateNonEmpty(value: string, field: string): string | null {
  if (!value || value.trim().length === 0) {
    return `${field} is required and cannot be empty`
  }
  return null
}

export function validateCreateUser(body: Record<string, unknown>): ValidationResult {
  const errors: string[] = []

  const nameError = validateNonEmpty(String(body['name'] ?? ''), 'name')
  if (nameError) errors.push(nameError)

  const emailError = validateNonEmpty(String(body['email'] ?? ''), 'email')
  if (emailError) {
    errors.push(emailError)
  } else if (!validateEmail(String(body['email']))) {
    errors.push('email must be a valid email address')
  }

  const validRoles = ['admin', 'member', 'viewer']
  if (body['role'] !== undefined && !validRoles.includes(String(body['role']))) {
    errors.push(`role must be one of: ${validRoles.join(', ')}`)
  }

  const result: ValidationResult = { valid: errors.length === 0, errors }
  if (result.valid) {
    console.log('[validation] create-user input passed validation', { email: body['email'] })
  } else {
    console.log('[validation] create-user input failed validation', { errors })
  }
  return result
}

export function validateCreateTask(body: Record<string, unknown>): ValidationResult {
  const errors: string[] = []

  const titleError = validateNonEmpty(String(body['title'] ?? ''), 'title')
  if (titleError) errors.push(titleError)

  const projectIdError = validateNonEmpty(String(body['projectId'] ?? ''), 'projectId')
  if (projectIdError) errors.push(projectIdError)

  const validStatuses = ['todo', 'in-progress', 'done', 'cancelled']
  if (body['status'] !== undefined && !validStatuses.includes(String(body['status']))) {
    errors.push(`status must be one of: ${validStatuses.join(', ')}`)
  }

  const validPriorities = ['low', 'medium', 'high', 'urgent']
  if (body['priority'] !== undefined && !validPriorities.includes(String(body['priority']))) {
    errors.push(`priority must be one of: ${validPriorities.join(', ')}`)
  }

  const result: ValidationResult = { valid: errors.length === 0, errors }
  if (result.valid) {
    console.log('[validation] create-task input passed validation', { title: body['title'] })
  } else {
    console.log('[validation] create-task input failed validation', { errors })
  }
  return result
}

export function validateCreateProject(body: Record<string, unknown>): ValidationResult {
  const errors: string[] = []

  const nameError = validateNonEmpty(String(body['name'] ?? ''), 'name')
  if (nameError) errors.push(nameError)

  const ownerIdError = validateNonEmpty(String(body['ownerId'] ?? ''), 'ownerId')
  if (ownerIdError) errors.push(ownerIdError)

  const result: ValidationResult = { valid: errors.length === 0, errors }
  if (result.valid) {
    console.log('[validation] create-project input passed validation', { name: body['name'] })
  } else {
    console.log('[validation] create-project input failed validation', { errors })
  }
  return result
}
