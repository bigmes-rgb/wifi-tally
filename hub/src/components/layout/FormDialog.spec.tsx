import React from 'react'
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import FormDialog from './FormDialog'

test("Save sends the form once, and the dialog's own settings stay off the page", () => {
  const submitted = jest.fn()
  const errors = jest.spyOn(console, "error").mockImplementation(() => {})
  try {
    render(<FormDialog data-testid="form" label="Rename Cam 1" open onClose={() => {}} onSubmit={submitted} isLoading={false}>
      <input aria-label="Name" defaultValue="Cam 1" />
    </FormDialog>)
    fireEvent.click(screen.getByTestId("form-submit"))
    expect(submitted).toHaveBeenCalledTimes(1)
    expect(errors).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
  }
})
