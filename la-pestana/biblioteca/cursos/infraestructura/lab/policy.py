"""Política didàctica pura. No és autenticació; els actors són fixtures."""
ROLE_ACTIONS={"lector":{"read"},"editor":{"read","propose"},"revisor":{"read","approve"},"operador":{"read","activate"}}
def allowed(actor, role, action, proposal_author=None, approved=False, revoked=False):
    if revoked or not actor or action not in ROLE_ACTIONS.get(role,set()):
        return False
    if action=="approve":
        return bool(proposal_author and actor!=proposal_author)
    if action=="activate":
        return approved is True
    return True
