"use client"

import { FormCheckbox, FormInput } from "@/components/application-wizard/form-field"
import { type CardProps } from "@/components/application-wizard/wizard-form"
import { WizardSection } from "@/components/application-wizard/wizard-section"
import { PERSONAL_ID_WIDTH } from "@/lib/utils"

// `coBorrower`: some loan types allow only a guarantor.
export function GuarantorCard({ coBorrower, ...props }: CardProps & { coBorrower: boolean }) {
  return (
    <WizardSection title={coBorrower ? "თანამსესხებელი / თავდები" : "თავდები"} description="დამატებითი პირების მონაცემები.">
      <div className="sm:col-span-2">
        <FormCheckbox {...props} name="has_coborrower_guarantor" label={coBorrower ? "თანამსესხებლის/თავდების არსებობა" : "თავდების არსებობა"} />
      </div>
      {props.form.has_coborrower_guarantor ? (
        <>
          {coBorrower ? (
            <>
              <FormInput {...props} name="co_borrower_name" label="თანამსესხებელი — სახელი, გვარი" />
              <FormInput {...props} name="co_borrower_personal_id" label="თანამსესხებელი — პირადი ნომერი" digits maxLength={11} className={PERSONAL_ID_WIDTH} />
            </>
          ) : null}
          <FormInput {...props} name="guarantor_name" label="თავდები — სახელი, გვარი" />
          <FormInput {...props} name="guarantor_personal_id" label="თავდები — პირადი ნომერი" digits maxLength={11} className={PERSONAL_ID_WIDTH} />
        </>
      ) : null}
    </WizardSection>
  )
}
