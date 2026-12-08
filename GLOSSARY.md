# Aesum payroll

Funded salary commitments settled in tUSD8 on QDay Aevum: an **Employer** locks pay up front so a **Worker** can see, prove, and withdraw earnings on a schedule.

## Language

**Employer**:
The party that funds and creates a **Pay Run**.
_Avoid_: Company, payer (unless contrasting with Worker), owner (reserve for vault key holder in safety docs)

**Worker**:
The person entitled to withdraw **Accrued** funds from a **Salary Stream**.
_Avoid_: Employee (legal status varies), contractor (role, not the domain noun), payee (Parapet language)

**Pay Run**:
One funded payroll commitment that creates one or more **Salary Streams** and locks tUSD8 for them.
_Avoid_: Payroll batch, invoice, order, checkout

**Salary Stream**:
A time-bounded claim on locked tUSD8 that unlocks linearly (or on the agreed schedule) for one **Worker**.
_Avoid_: Vesting schedule alone, payment, subscription, Checkout

**Deposit**:
The tUSD8 locked into a **Salary Stream** when the **Pay Run** is created.
_Avoid_: Balance (ambiguous), escrow (legal term)

**Accrued**:
The portion of the **Deposit** the **Worker** has earned so far and may withdraw.
_Avoid_: Vested (ok synonym in docs; prefer Accrued in code/tests), earned unpaid

**Unvested**:
The portion of the **Deposit** not yet **Accrued**; may return to the **Employer** on **Cancel**.
_Avoid_: Remaining, locked remainder (use only in UI copy)

**Withdraw**:
The **Worker** action that pays out **Accrued** funds not yet taken.
_Avoid_: Claim (reserve for liquidity prototype), cash out

**Cancel**:
The **Employer** action that ends a **Salary Stream**: **Worker** keeps **Accrued**; **Unvested** returns to **Employer**.
_Avoid_: Clawback (the policy name), revoke (agent keys), refund (merchant flows)

**Clawback Rule**:
The money rule that funds are locked at **Pay Run** creation and only **Unvested** can return via **Cancel**.
_Avoid_: Guarantee (marketing), trustless (vague)

**Manager**:
An address the **Employer** authorises to create **Pay Runs** within caps.
_Avoid_: Agent (Parapet / AI spend), admin

**Stream Claim** (prototype):
A transferable right against a funded **Salary Stream**, used only to show the stream is financeable.
_Avoid_: Loan, NFT payroll product, lending market
