import hashlib
import json
from typing import Dict, List, Any

class ConsensusProtocol:
    """
    Implements a multi-party verification system to prevent any single entity
    from usurping power. This protocol ensures that transactions and state
    changes are validated by a distributed network of participants, making
    it extremely difficult for any single entity to manipulate the system.
    """

    def __init__(self, participants: List[str]):
        """
        Initializes the consensus protocol with a list of participant identifiers.

        Args:
            participants: A list of unique identifiers for each participating entity.
        """
        if not participants:
            raise ValueError("Consensus protocol requires at least one participant.")
        self.participants = set(participants)
        self.current_block_proposals: Dict[str, Dict[str, Any]] = {}
        self.validated_blocks: List[Dict[str, Any]] = []
        self.minimum_participants_for_consensus = (len(participants) // 2) + 1

    def propose_block(self, block_data: Dict[str, Any], proposer_id: str) -> bool:
        """
        Allows a participant to propose a new block for validation.

        Args:
            block_data: The data contained within the block (e.g., transactions).
            proposer_id: The identifier of the participant proposing the block.

        Returns:
            True if the block proposal was accepted for validation, False otherwise.
        """
        if proposer_id not in self.participants:
            print(f"Error: Proposer '{proposer_id}' is not a registered participant.")
            return False

        block_hash = self._calculate_block_hash(block_data)
        if block_hash in self.current_block_proposals:
            print(f"Warning: Block with hash {block_hash} has already been proposed.")
            return False

        self.current_block_proposals[block_hash] = {
            "data": block_data,
            "proposer": proposer_id,
            "votes": {}
        }
        print(f"Block proposed by {proposer_id} with hash {block_hash}.")
        return True

    def vote_on_block(self, block_hash: str, voter_id: str, vote: bool) -> bool:
        """
        Allows a participant to cast a vote for or against a proposed block.

        Args:
            block_hash: The hash of the block being voted on.
            voter_id: The identifier of the participant casting the vote.
            vote: True for a 'yes' vote, False for a 'no' vote.

        Returns:
            True if the vote was successfully recorded, False otherwise.
        """
        if voter_id not in self.participants:
            print(f"Error: Voter '{voter_id}' is not a registered participant.")
            return False

        if block_hash not in self.current_block_proposals:
            print(f"Error: Block with hash {block_hash} not found for voting.")
            return False

        if voter_id in self.current_block_proposals[block_hash]["votes"]:
            print(f"Warning: Participant '{voter_id}' has already voted on block {block_hash}.")
            return False

        self.current_block_proposals[block_hash]["votes"][voter_id] = vote
        print(f"Vote recorded from {voter_id} on block {block_hash}: {'Yes' if vote else 'No'}.")

        # Check for consensus after each vote
        self._check_for_consensus(block_hash)
        return True

    def _check_for_consensus(self, block_hash: str):
        """
        Checks if a proposed block has reached consensus among participants.
        If consensus is reached, the block is moved to validated_blocks.

        Args:
            block_hash: The hash of the block to check for consensus.
        """
        if block_hash not in self.current_block_proposals:
            return

        proposal = self.current_block_proposals[block_hash]
        votes = proposal["votes"]
        total_votes = len(votes)
        yes_votes = sum(1 for v in votes.values() if v)
        no_votes = total_votes - yes_votes

        print(f"Consensus check for block {block_hash}: Yes={yes_votes}, No={no_votes}, Total Votes={total_votes}")

        if total_votes >= self.minimum_participants_for_consensus:
            if yes_votes >= self.minimum_participants_for_consensus:
                print(f"Consensus reached for block {block_hash}! Adding to validated blocks.")
                self.validated_blocks.append(proposal)
                del self.current_block_proposals[block_hash]
            else:
                print(f"Block {block_hash} did not reach consensus (not enough 'yes' votes). Discarding.")
                del self.current_block_proposals[block_hash]
        else:
            print(f"Consensus not yet reached for block {block_hash}. Waiting for more votes.")

    def get_validated_blocks(self) -> List[Dict[str, Any]]:
        """
        Returns a list of all blocks that have successfully passed consensus.

        Returns:
            A list of validated block data.
        """
        return self.validated_blocks

    def _calculate_block_hash(self, block_data: Dict[str, Any]) -> str:
        """
        Calculates a SHA-256 hash for the given block data.
        Ensures consistent hashing by serializing the data.

        Args:
            block_data: The data to hash.

        Returns:
            The SHA-256 hash of the block data as a hexadecimal string.
        """
        # Ensure consistent ordering of keys for hashing
        block_string = json.dumps(block_data, sort_keys=True).encode('utf-8')
        return hashlib.sha256(block_string).hexdigest()

    def is_valid_state(self) -> bool:
        """
        Checks if the current state of the system is valid based on validated blocks.
        This is a placeholder and would typically involve checking the integrity
        of the ledger based on the sequence of validated blocks.

        Returns:
            True if the state is considered valid, False otherwise.
        """
        # In a real system, this would involve complex state validation logic
        # based on the history of validated blocks. For this example, we assume
        # that if we have validated blocks, the state is progressing.
        print("Performing state validation (placeholder).")
        return True

    def get_participant_count(self) -> int:
        """
        Returns the total number of registered participants.

        Returns:
            The count of participants.
        """
        return len(self.participants)

    def get_minimum_consensus_threshold(self) -> int:
        """
        Returns the minimum number of participants required to reach consensus.

        Returns:
            The minimum consensus threshold.
        """
        return self.minimum_participants_for_consensus

    def get_pending_block_proposals(self) -> Dict[str, Dict[str, Any]]:
        """
        Returns a dictionary of blocks currently awaiting consensus.

        Returns:
            A dictionary where keys are block hashes and values are proposal details.
        """
        return self.current_block_proposals