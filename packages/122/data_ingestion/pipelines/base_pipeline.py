import abc
from typing import Any, Dict, List, Optional

class BasePipeline(abc.ABC):
    """
    An abstract base class that defines the interface for all data ingestion pipelines.
    It includes methods for extract, transform, and load (ETL).
    """

    def __init__(self, config: Optional[Dict[str, Any]] = None):
        """
        Initializes the pipeline with an optional configuration dictionary.

        Args:
            config: A dictionary containing configuration parameters for the pipeline.
        """
        self.config = config if config is not None else {}

    @abc.abstractmethod
    def extract(self) -> List[Any]:
        """
        Extracts data from a source.

        This method should be implemented by subclasses to define the data extraction logic.
        It should return a list of data items.

        Returns:
            A list of extracted data items.
        """
        pass

    @abc.abstractmethod
    def transform(self, data: List[Any]) -> List[Any]:
        """
        Transforms the extracted data.

        This method should be implemented by subclasses to define the data transformation logic.
        It takes a list of data items as input and returns a list of transformed data items.

        Args:
            data: A list of data items to be transformed.

        Returns:
            A list of transformed data items.
        """
        pass

    @abc.abstractmethod
    def load(self, transformed_data: List[Any]) -> bool:
        """
        Loads the transformed data into a destination.

        This method should be implemented by subclasses to define the data loading logic.
        It takes a list of transformed data items as input and should return True if the
        load operation was successful, False otherwise.

        Args:
            transformed_data: A list of transformed data items to be loaded.

        Returns:
            True if the load was successful, False otherwise.
        """
        pass

    def run(self) -> bool:
        """
        Executes the entire ETL pipeline: extract, transform, and load.

        Returns:
            True if the pipeline execution was successful, False otherwise.
        """
        try:
            extracted_data = self.extract()
            if not extracted_data:
                print("No data extracted. Pipeline terminated.")
                return False

            transformed_data = self.transform(extracted_data)
            if not transformed_data:
                print("No data transformed. Pipeline terminated.")
                return False

            load_success = self.load(transformed_data)
            if load_success:
                print("Pipeline executed successfully.")
            else:
                print("Pipeline load step failed.")
            return load_success

        except Exception as e:
            print(f"An error occurred during pipeline execution: {e}")
            return False

# Sources and additional information:
# - HOLC Guide to Legislative Drafting: https://www.house.gov/legislative-drafting/guide-to-legislative-drafting
# - Python's abc module documentation: https://docs.python.org/3/library/abc.html
# - Typing module documentation: https://docs.python.org/3/library/typing.html